import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/app_models.dart';
import '../services/api_service.dart';
import '../services/data_service.dart';

class AuthProvider extends ChangeNotifier {
  AppUser? _currentUser;
  bool _isLoading = false;
  String? _error;

  AppUser? get currentUser => _currentUser;
  bool get isLoading => _isLoading;
  String? get error => _error;
  bool get isLoggedIn => _currentUser != null;
  UserRole get currentRole => _currentUser?.role ?? UserRole.student;

  Future<bool> login(String credential, String password, UserRole role) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    if (credential.isEmpty || password.isEmpty) {
      _error = 'Please enter your credentials';
      _isLoading = false;
      notifyListeners();
      return false;
    }

    // Try real API
    final result = await ApiService.login(credential, password, role.name);
    if (result != null) {
      // Fetch rich profile after login
      final profile = await ApiService.getUserProfile();
      if (profile != null) {
        _currentUser = AppUser(
          id: profile['id'],
          name: profile['name'],
          email: profile['email'] ?? '',
          phone: profile['phone'] ?? '',
          role: role,
          avatarInitials: profile['avatarInitials'] ?? '',
          employeeId: role == UserRole.teacher ? profile['employeeId'] ?? profile['mappedId'] : null,
          studentId: role == UserRole.student ? profile['studentId'] ?? profile['mappedId'] : null,
          parentOf: role == UserRole.parent ? profile['parentOf'] ?? profile['mappedId'] : null,
        );
        DataService.setCurrentUser(profile, role);
        
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString('userId', _currentUser!.id);
        await prefs.setString('userRole', role.name);
        _isLoading = false;
        notifyListeners();
        return true;
      }
    }

    _error = 'Invalid credentials. Please try again.';
    _isLoading = false;
    notifyListeners();
    return false;
  }

  Future<void> autoLogin() async {
    final prefs = await SharedPreferences.getInstance();
    final userId = prefs.getString('userId');
    final roleStr = prefs.getString('userRole');
    if (userId != null && roleStr != null) {
      final role = UserRole.values.firstWhere(
        (r) => r.name == roleStr,
        orElse: () => UserRole.student,
      );

      // Try loading from API
      final profile = await ApiService.getUserProfile();
      if (profile != null) {
        _currentUser = AppUser(
          id: profile['id'],
          name: profile['name'],
          email: profile['email'] ?? '',
          phone: profile['phone'] ?? '',
          role: role,
          avatarInitials: profile['avatarInitials'] ?? '',
          employeeId: role == UserRole.teacher ? profile['employeeId'] ?? profile['mappedId'] : null,
          studentId: role == UserRole.student ? profile['studentId'] ?? profile['mappedId'] : null,
          parentOf: role == UserRole.parent ? profile['parentOf'] ?? profile['mappedId'] : null,
        );
        DataService.setCurrentUser(profile, role);
      } else {
        // Clear session if invalid
        logout();
      }
    }
  }

  Future<void> logout() async {
    _currentUser = null;
    await ApiService.clearToken();
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('userId');
    await prefs.remove('userRole');
    notifyListeners();
  }
}
