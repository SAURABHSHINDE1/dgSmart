import 'package:flutter/material.dart';
import '../models/app_models.dart';
import 'api_service.dart';

/// Unified data layer: calls the real backend API.
class DataService {
  // ─── ATTENDANCE ──────────────────────────────────────────────────────────
  static Future<AttendanceSummary> getAttendanceSummary({int? month, int? year}) async {
    try {
      final result = await ApiService.getAttendanceSummary(month: month, year: year);
      if (result != null) return result;
    } catch (_) {}
    return AttendanceSummary(present: 0, absent: 0, holiday: 0, late: 0, percentage: 0, monthlyData: {});
  }

  static Future<List<AttendanceRecord>> getRecentAttendance() async {
    try {
      final result = await ApiService.getRecentAttendance();
      return result;
    } catch (_) {}
    return [];
  }

  static Future<List<Map<String, dynamic>>> getClassAttendance(String className) async {
    try {
      final result = await ApiService.getClassAttendance(className);
      return result;
    } catch (_) {}
    return [];
  }

  // ─── HOMEWORK ────────────────────────────────────────────────────────────
  static Future<List<Homework>> getStudentHomework() async {
    try {
      final result = await ApiService.getStudentHomework();
      return result;
    } catch (_) {}
    return [];
  }

  static Future<List<Homework>> getTeacherHomework() async {
    try {
      final result = await ApiService.getTeacherHomework();
      return result;
    } catch (_) {}
    return [];
  }

  // ─── EXAMS ───────────────────────────────────────────────────────────────
  static Future<ExamResult?> getStudentExamResult() async {
    try {
      final results = await ApiService.getExamResults();
      if (results.isNotEmpty) return results.first;
    } catch (_) {}
    return null;
  }

  // ─── TIMETABLE ───────────────────────────────────────────────────────────
  static Future<List<TimetablePeriod>> getTimetable({String? day}) async {
    try {
      final result = await ApiService.getTimetable(day: day);
      return result;
    } catch (_) {}
    return [];
  }

  // ─── NOTICES ─────────────────────────────────────────────────────────────
  static Future<List<Notice>> getNotices() async {
    try {
      final result = await ApiService.getNotices();
      return result;
    } catch (_) {}
    return [];
  }

  // ─── FEES ────────────────────────────────────────────────────────────────
  static Future<List<FeeItem>> getFees({String? studentId}) async {
    try {
      final result = await ApiService.getFees(studentId: studentId);
      return result;
    } catch (_) {}
    return [];
  }

  static Future<List<FeeTransaction>> getFeeTransactions({String? studentId}) async {
    try {
      final result = await ApiService.getFeeTransactions(studentId: studentId);
      return result;
    } catch (_) {}
    return [];
  }

  // ─── LEAVE ───────────────────────────────────────────────────────────────
  static Future<List<LeaveRequest>> getLeaveRequests() async {
    try {
      final result = await ApiService.getLeaveRequests();
      return result;
    } catch (_) {}
    return [];
  }

  // ─── MEETINGS ────────────────────────────────────────────────────────────
  static Future<List<Meeting>> getMeetings() async {
    try {
      final result = await ApiService.getMeetings();
      return result;
    } catch (_) {}
    return [];
  }

  // ─── USERS ───────────────────────────────────────────────────────────────
  static Future<Map<String, dynamic>?> getUserProfile() async {
    try {
      return await ApiService.getUserProfile();
    } catch (_) {}
    return null;
  }

  // ─── ADMIN ───────────────────────────────────────────────────────────────
  static Future<Map<String, dynamic>> getAdminDashboard() async {
    try {
      final result = await ApiService.getAdminDashboard();
      if (result != null) return result;
    } catch (_) {}
    return {};
  }

  static Student? _currentStudent;
  static Teacher? _currentTeacher;

  static void setCurrentUser(Map<String, dynamic> json, UserRole role) {
    if (role == UserRole.student) {
      _currentStudent = Student(
        id: json['id'],
        name: json['name'],
        rollNo: json['rollNo'] ?? '',
        className: json['className'] ?? '',
        division: json['division'] ?? '',
        parentName: json['parentName'] ?? '',
        parentPhone: json['parentPhone'] ?? '',
        email: json['email'] ?? '',
        dob: json['dob'] ?? '',
        address: json['address'] ?? '',
        admissionNo: json['admissionNo'] ?? '',
        classTeacher: json['classTeacher'] ?? '',
        feeStatus: json['feeStatus'] == 'paid' ? FeeStatus.paid : FeeStatus.pending,
        attendance: (json['attendance'] ?? 0).toDouble(),
        avgScore: (json['avgScore'] ?? 0).toDouble(),
        classRank: json['classRank'] ?? 0,
        activities: json['activities'] ?? 0,
      );
    } else if (role == UserRole.teacher) {
      _currentTeacher = Teacher(
        id: json['id'],
        name: json['name'],
        employeeId: json['employeeId'] ?? '',
        subject: json['subject'] ?? '',
        department: json['department'] ?? '',
        phone: json['phone'] ?? '',
        email: json['email'] ?? '',
        qualification: json['qualification'] ?? '',
        classes: List<String>.from(json['classes'] ?? []),
        attendance: (json['attendance'] ?? 0).toDouble(),
        status: json['status'] ?? 'Active',
        experience: json['experience'] ?? 0,
      );
    }
  }

  static Student getStudent() => _currentStudent ?? Student(
    id: '', name: 'Loading...', rollNo: '', className: '', division: '',
    parentName: '', parentPhone: '', email: '', dob: '', address: '',
    admissionNo: '', classTeacher: '', feeStatus: FeeStatus.paid,
    attendance: 0, avgScore: 0, classRank: 0, activities: 0,
  );

  static Teacher getTeacher([int index = 0]) => _currentTeacher ?? Teacher(
    id: '', name: 'Loading...', employeeId: '', subject: '', department: '',
    phone: '', email: '', qualification: '', classes: [], attendance: 0, status: '', experience: 0,
  );

  static Future<List<Map<String, dynamic>>> getMarksEntryList() async {
    try {
      final students = await ApiService.getStudents();
      return students.map((s) => {
        'studentId': s['id'],
        'name': s['name'] ?? 'Unknown',
        'marks': 0, // Default marks
        'grade': '-',
        'color': const Color(0xFF3b9ef5)
      }).toList();
    } catch (_) {}
    return [];
  }

  static Future<List<Map<String, dynamic>>> getTeacherTodayClasses() async {
    try {
      final periods = await ApiService.getTimetable();
      return periods.map((p) => {
        'subject': p.subject,
        'class': p.room, // Room is basically mapped to class in DB often
        'time': '${p.startTime} - ${p.endTime}',
        'room': p.room,
        'status': 'Upcoming',
        'bgColor': p.bgColor,
        'textColor': p.textColor,
        'icon': p.icon,
      }).toList();
    } catch (_) {}
    return [];
  }
}
