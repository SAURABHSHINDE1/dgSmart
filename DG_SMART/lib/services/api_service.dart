import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../models/app_models.dart';
import 'package:flutter/material.dart';
import '../core/theme/app_theme.dart';

class ApiService {
  static const String baseUrl = 'http://localhost:5000/api';
  static String? _token;

  // ──── TOKEN MANAGEMENT ────────────────────────────────────────────────────
  static Future<void> setToken(String token) async {
    _token = token;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('jwt_token', token);
  }

  static Future<String?> getToken() async {
    if (_token != null) return _token;
    final prefs = await SharedPreferences.getInstance();
    _token = prefs.getString('jwt_token');
    return _token;
  }

  static Future<void> clearToken() async {
    _token = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('jwt_token');
  }

  static Map<String, String> get _authHeaders => {
    'Content-Type': 'application/json',
    if (_token != null) 'Authorization': 'Bearer $_token',
  };

  // ──── AUTH APIS ───────────────────────────────────────────────────────────

  static Future<Map<String, dynamic>?> login(String credential, String password, String role) async {
    try {
      final res = await http.post(
        Uri.parse('$baseUrl/auth/login'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({'credential': credential, 'password': password, 'role': role}),
      );
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        await setToken(data['token']);
        return data;
      }
      return null;
    } catch (e) {
      debugPrint('Login API error: $e');
      return null;
    }
  }

  static Future<bool> register(Map<String, dynamic> userData) async {
    try {
      final res = await http.post(
        Uri.parse('$baseUrl/auth/register'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode(userData),
      );
      return res.statusCode == 201;
    } catch (e) {
      debugPrint('Register API error: $e');
      return false;
    }
  }

  // ──── USER PROFILE ────────────────────────────────────────────────────────

  static Future<Map<String, dynamic>?> getUserProfile() async {
    try {
      await getToken();
      final res = await http.get(Uri.parse('$baseUrl/users/profile'), headers: _authHeaders);
      if (res.statusCode == 200) return jsonDecode(res.body);
      return null;
    } catch (e) {
      debugPrint('Profile API error: $e');
      return null;
    }
  }

  // ──── ATTENDANCE ──────────────────────────────────────────────────────────

  static Future<AttendanceSummary?> getAttendanceSummary({int? month, int? year}) async {
    try {
      await getToken();
      final m = month ?? DateTime.now().month;
      final y = year ?? DateTime.now().year;
      final res = await http.get(Uri.parse('$baseUrl/attendance/summary?month=$m&year=$y'), headers: _authHeaders);
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body);
        final Map<int, AttendanceStatus> monthlyData = {};
        if (data['monthlyData'] != null) {
          (data['monthlyData'] as Map<String, dynamic>).forEach((key, value) {
            final day = int.parse(key);
            monthlyData[day] = _parseAttendanceStatus(value);
          });
        }
        return AttendanceSummary(
          present: data['present'] ?? 0,
          absent: data['absent'] ?? 0,
          holiday: data['holiday'] ?? 0,
          late: data['late'] ?? 0,
          percentage: (data['percentage'] ?? 0).toDouble(),
          monthlyData: monthlyData,
        );
      }
      return null;
    } catch (e) {
      debugPrint('Attendance summary API error: $e');
      return null;
    }
  }

  static Future<List<AttendanceRecord>> getRecentAttendance() async {
    try {
      await getToken();
      final res = await http.get(Uri.parse('$baseUrl/attendance/recent'), headers: _authHeaders);
      if (res.statusCode == 200) {
        final List data = jsonDecode(res.body);
        return data.map((r) => AttendanceRecord(
          id: r['id'],
          studentId: r['studentId'],
          studentName: r['studentName'] ?? '',
          date: DateTime.parse(r['date']),
          status: _parseAttendanceStatus(r['status']),
          checkInTime: r['checkInTime'],
          className: r['className'] ?? '',
          subject: r['subject'] ?? 'All',
        )).toList();
      }
      return [];
    } catch (e) {
      debugPrint('Recent attendance API error: $e');
      return [];
    }
  }

  static Future<List<Map<String, dynamic>>> getClassAttendance(String className) async {
    try {
      await getToken();
      final date = DateTime.now().toIso8601String().split('T')[0];
      final res = await http.get(Uri.parse('$baseUrl/attendance/class?className=$className&date=$date'), headers: _authHeaders);
      if (res.statusCode == 200) {
        return List<Map<String, dynamic>>.from(jsonDecode(res.body));
      }
      return [];
    } catch (e) {
      debugPrint('Class attendance API error: $e');
      return [];
    }
  }

  // ──── HOMEWORK ────────────────────────────────────────────────────────────

  static Future<List<Homework>> getStudentHomework() async {
    try {
      await getToken();
      final res = await http.get(Uri.parse('$baseUrl/homework'), headers: _authHeaders);
      if (res.statusCode == 200) {
        final List data = jsonDecode(res.body);
        return data.map((h) => Homework(
          id: h['id'],
          title: h['title'] ?? '',
          subject: h['subject'] ?? '',
          teacherName: h['teacherName'] ?? '',
          className: h['className'] ?? '',
          description: h['description'] ?? '',
          dueDate: DateTime.tryParse(h['dueDate'] ?? '') ?? DateTime.now(),
          isCompleted: (h['isCompleted'] ?? 0) == 1,
        )).toList();
      }
      return [];
    } catch (e) {
      debugPrint('Homework API error: $e');
      return [];
    }
  }

  static Future<List<Homework>> getTeacherHomework() async {
    try {
      await getToken();
      final res = await http.get(Uri.parse('$baseUrl/homework/teacher'), headers: _authHeaders);
      if (res.statusCode == 200) {
        final List data = jsonDecode(res.body);
        return data.map((h) => Homework(
          id: h['id'],
          title: h['title'] ?? '',
          subject: h['subject'] ?? '',
          teacherName: h['teacherName'] ?? '',
          className: h['className'] ?? '',
          description: h['description'] ?? '',
          dueDate: DateTime.tryParse(h['dueDate'] ?? '') ?? DateTime.now(),
          isCompleted: false,
          submittedCount: h['submittedCount'],
          totalCount: h['totalCount'],
        )).toList();
      }
      return [];
    } catch (e) {
      debugPrint('Teacher homework API error: $e');
      return [];
    }
  }

  // ──── EXAMS ───────────────────────────────────────────────────────────────

  static Future<List<ExamResult>> getExamResults() async {
    try {
      await getToken();
      final res = await http.get(Uri.parse('$baseUrl/exams/results'), headers: _authHeaders);
      if (res.statusCode == 200) {
        final List data = jsonDecode(res.body);
        return data.map((e) => ExamResult(
          id: e['id'],
          examName: e['examName'] ?? '',
          studentName: e['studentName'] ?? '',
          className: e['className'] ?? '',
          subjects: (e['subjects'] as List? ?? []).map((s) => SubjectMark(
            subject: s['subject'] ?? '',
            marks: s['marks'] ?? 0,
            maxMarks: s['maxMarks'] ?? 100,
            grade: s['grade'] ?? '',
            remarks: s['remarks'] ?? '',
            color: _parseColor(s['color']),
          )).toList(),
          avgPercentage: (e['avgPercentage'] ?? 0).toDouble(),
          grade: e['grade'] ?? '',
          rank: e['rank'] ?? 0,
        )).toList();
      }
      return [];
    } catch (e) {
      debugPrint('Exam results API error: $e');
      return [];
    }
  }

  // ──── TIMETABLE ───────────────────────────────────────────────────────────

  static Future<List<TimetablePeriod>> getTimetable({String? day}) async {
    try {
      await getToken();
      final dayParam = day ?? DateTime.now().toLocal().weekday.toString();
      final res = await http.get(Uri.parse('$baseUrl/timetable?day=$dayParam'), headers: _authHeaders);
      if (res.statusCode == 200) {
        final List data = jsonDecode(res.body);
        return data.map((t) => TimetablePeriod(
          subject: t['subject'] ?? '',
          teacher: t['teacherName'] ?? '',
          room: t['room'] ?? '',
          startTime: t['startTime'] ?? '',
          endTime: t['endTime'] ?? '',
          bgColor: _parseColor(t['bgColor'] ?? '#E3F2FD'),
          textColor: _parseColor(t['textColor'] ?? '#1E293B'),
          icon: t['icon'] ?? '📖',
        )).toList();
      }
      return [];
    } catch (e) {
      debugPrint('Timetable API error: $e');
      return [];
    }
  }

  // ──── NOTICES ─────────────────────────────────────────────────────────────

  static Future<List<Notice>> getNotices() async {
    try {
      await getToken();
      final res = await http.get(Uri.parse('$baseUrl/notices'), headers: _authHeaders);
      if (res.statusCode == 200) {
        final List data = jsonDecode(res.body);
        return data.map((n) => Notice(
          id: n['id'],
          title: n['title'] ?? '',
          description: n['description'] ?? '',
          date: DateTime.tryParse(n['date'] ?? '') ?? DateTime.now(),
          icon: n['icon'] ?? '📢',
          dotColor: _parseColor(n['dotColor'] ?? '#FF5252'),
          targetAudience: n['targetAudience'] ?? 'All',
          deliveredCount: n['deliveredCount'],
        )).toList();
      }
      return [];
    } catch (e) {
      debugPrint('Notices API error: $e');
      return [];
    }
  }

  // ──── FEES ────────────────────────────────────────────────────────────────

  static Future<List<FeeItem>> getFees({String? studentId}) async {
    try {
      await getToken();
      final query = studentId != null ? '?studentId=$studentId' : '';
      final res = await http.get(Uri.parse('$baseUrl/fees$query'), headers: _authHeaders);
      if (res.statusCode == 200) {
        final List data = jsonDecode(res.body);
        return data.map((f) => FeeItem(
          name: f['name'] ?? '',
          amount: (f['amount'] ?? 0).toDouble(),
          status: _parseFeeStatus(f['status']),
          paidDate: f['paidDate'],
        )).toList();
      }
      return [];
    } catch (e) {
      debugPrint('Fees API error: $e');
      return [];
    }
  }

  static Future<List<FeeTransaction>> getFeeTransactions({String? studentId}) async {
    try {
      await getToken();
      final query = studentId != null ? '?studentId=$studentId' : '';
      final res = await http.get(Uri.parse('$baseUrl/fees/transactions$query'), headers: _authHeaders);
      if (res.statusCode == 200) {
        final List data = jsonDecode(res.body);
        return data.map((t) => FeeTransaction(
          id: t['id'],
          title: t['title'] ?? '',
          subtitle: t['subtitle'] ?? '',
          amount: (t['amount'] ?? 0).toDouble(),
          date: DateTime.tryParse(t['date'] ?? '') ?? DateTime.now(),
          isCredit: t['isCredit'] == 1 || t['isCredit'] == true,
        )).toList();
      }
      return [];
    } catch (e) {
      debugPrint('Fee transactions API error: $e');
      return [];
    }
  }

  // ──── LEAVE ───────────────────────────────────────────────────────────────

  static Future<List<LeaveRequest>> getLeaveRequests() async {
    try {
      await getToken();
      final res = await http.get(Uri.parse('$baseUrl/leave/requests'), headers: _authHeaders);
      if (res.statusCode == 200) {
        final List data = jsonDecode(res.body);
        return data.map((l) => LeaveRequest(
          id: l['id'],
          teacherName: l['teacherName'] ?? '',
          teacherId: l['teacherId'] ?? '',
          leaveType: l['leaveType'] ?? '',
          fromDate: DateTime.tryParse(l['fromDate'] ?? '') ?? DateTime.now(),
          toDate: DateTime.tryParse(l['toDate'] ?? '') ?? DateTime.now(),
          reason: l['reason'] ?? '',
          status: _parseLeaveStatus(l['status']),
          days: l['days'] ?? 1,
        )).toList();
      }
      return [];
    } catch (e) {
      debugPrint('Leave API error: $e');
      return [];
    }
  }

  // ──── MEETINGS ────────────────────────────────────────────────────────────

  static Future<List<Meeting>> getMeetings() async {
    try {
      await getToken();
      final res = await http.get(Uri.parse('$baseUrl/meetings'), headers: _authHeaders);
      if (res.statusCode == 200) {
        final List data = jsonDecode(res.body);
        return data.map((m) => Meeting(
          id: m['id'],
          parentName: m['parentName'] ?? '',
          teacherName: m['teacherName'] ?? '',
          subject: m['subject'] ?? '',
          date: DateTime.tryParse(m['date'] ?? '') ?? DateTime.now(),
          time: m['time'] ?? '',
          room: m['room'] ?? '',
          status: m['status'] ?? 'Confirmed',
          message: m['message'],
        )).toList();
      }
      return [];
    } catch (e) {
      debugPrint('Meetings API error: $e');
      return [];
    }
  }

  static Future<List<Map<String, dynamic>>> getStudents() async {
    try {
      await getToken();
      final res = await http.get(Uri.parse('$baseUrl/users/students'), headers: _authHeaders);
      if (res.statusCode == 200) {
        return List<Map<String, dynamic>>.from(jsonDecode(res.body));
      }
      return [];
    } catch (e) {
      debugPrint('Students API error: $e');
      return [];
    }
  }

  // ──── ADMIN ───────────────────────────────────────────────────────────────

  static Future<Map<String, dynamic>?> getAdminDashboard() async {
    try {
      await getToken();
      final res = await http.get(Uri.parse('$baseUrl/admin/dashboard'), headers: _authHeaders);
      if (res.statusCode == 200) return jsonDecode(res.body);
      return null;
    } catch (e) {
      debugPrint('Admin dashboard API error: $e');
      return null;
    }
  }

  // ──── HELPERS ─────────────────────────────────────────────────────────────

  static AttendanceStatus _parseAttendanceStatus(String? status) {
    switch (status) {
      case 'present': return AttendanceStatus.present;
      case 'absent': return AttendanceStatus.absent;
      case 'late': return AttendanceStatus.late;
      case 'holiday': return AttendanceStatus.holiday;
      default: return AttendanceStatus.present;
    }
  }

  static FeeStatus _parseFeeStatus(String? status) {
    switch (status) {
      case 'paid': return FeeStatus.paid;
      case 'pending': return FeeStatus.pending;
      case 'overdue': return FeeStatus.overdue;
      default: return FeeStatus.pending;
    }
  }

  static LeaveStatus _parseLeaveStatus(String? status) {
    switch (status) {
      case 'approved': return LeaveStatus.approved;
      case 'rejected': return LeaveStatus.rejected;
      default: return LeaveStatus.pending;
    }
  }

  static Color _parseColor(dynamic colorStr) {
    if (colorStr == null) return const Color(0xFF3b9ef5);
    if (colorStr is String && colorStr.startsWith('#')) {
      return Color(int.parse(colorStr.replaceFirst('#', '0xFF')));
    }
    return const Color(0xFF3b9ef5);
  }
}
