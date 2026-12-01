-- Synthetic showcase records only. Safe to run repeatedly.
-- Demo account passwords are listed in the Next.js app README.

INSERT INTO school_class (class_id, class_name, section, academic_year, room_number) VALUES
    (1, 'Class 6', 'A', '2026', 'Room 06'),
    (2, 'Class 7', 'A', '2026', 'Room 07'),
    (3, 'Class 8', 'B', '2026', 'Room 08'),
    (4, 'Class 9', 'A', '2026', 'Room 09'),
    (5, 'Class 10', 'B', '2026', 'Room 10')
ON CONFLICT (class_id) DO NOTHING;

INSERT INTO teacher
    (teacher_id, full_name, qualification, specialization, phone_number, email, joining_date)
VALUES
    (201, 'Kamal Hossain', 'MSc', 'Mathematics', '+880 1700-000201', 'kamal@example.test', '2020-01-10'),
    (202, 'Farzana Begum', 'MSc', 'English', '+880 1700-000202', 'farzana@example.test', '2019-03-15'),
    (203, 'Hasan Ali', 'BSc', 'Physics', '+880 1700-000203', 'hasan@example.test', '2021-06-20'),
    (204, 'Nusrat Islam', 'MSc', 'Chemistry', '+880 1700-000204', 'nusrat@example.test', '2018-08-12'),
    (205, 'Rahman Khan', 'BSc', 'Biology', '+880 1700-000205', 'rahman@example.test', '2022-02-05'),
    (4567, 'Demo Teacher', 'MEd', 'Mathematics', '+880 1700-004567', 'demo.teacher@example.test', '2024-01-10')
ON CONFLICT (teacher_id) DO NOTHING;

INSERT INTO subject (subject_id, subject_name, subject_code, credit_hours) VALUES
    (301, 'Mathematics', 'MATH101', 4.0),
    (302, 'English', 'ENG101', 3.0),
    (303, 'Physics', 'PHY101', 4.0),
    (304, 'Chemistry', 'CHEM101', 3.0),
    (305, 'Biology', 'BIO101', 3.0)
ON CONFLICT (subject_id) DO NOTHING;

INSERT INTO student
    (student_id, full_name, dob, gender, address, admission_date, status, class_id)
VALUES
    (2211120, 'Rahim Ahmed', '2013-05-12', 'Male', 'Mirpur, Dhaka', '2022-01-10', 'Active', 1),
    (2321121, 'Nusrat Jahan', '2012-08-20', 'Female', 'Uttara, Dhaka', '2023-05-12', 'Active', 2),
    (2431122, 'Tanvir Hasan', '2011-03-15', 'Male', 'Dhanmondi, Dhaka', '2024-09-15', 'Active', 3),
    (2511123, 'Ayesha Akter', '2010-11-25', 'Female', 'Mohammadpur, Dhaka', '2025-01-20', 'Active', 4),
    (2521124, 'Sakib Hossain', '2009-07-08', 'Male', 'Banani, Dhaka', '2025-05-10', 'Active', 5)
ON CONFLICT (student_id) DO NOTHING;

INSERT INTO guardian (student_id, guardian_name, guardian_phone) VALUES
    (2211120, 'Abdul Karim', '+880 1700-001006'),
    (2321121, 'Mizanur Rahman', '+880 1700-001007'),
    (2431122, 'Jamal Uddin', '+880 1700-001008'),
    (2511123, 'Abdul Hakim', '+880 1700-001009'),
    (2521124, 'Rafiqul Islam', '+880 1700-001010')
ON CONFLICT (student_id, guardian_name) DO NOTHING;

INSERT INTO teacher_class (teacher_id, class_id) VALUES
    (201, 1), (202, 2), (203, 3), (204, 4), (205, 5),
    (4567, 1), (4567, 2)
ON CONFLICT (teacher_id, class_id) DO NOTHING;

INSERT INTO attendance_record (student_id, class_id, attendance_date, attendance_status) VALUES
    (2211120, 1, '2026-11-30', 'Present'),
    (2321121, 2, '2026-11-30', 'Absent'),
    (2431122, 3, '2026-11-30', 'Present'),
    (2511123, 4, '2026-11-30', 'Late'),
    (2521124, 5, '2026-11-30', 'Present')
ON CONFLICT (student_id, attendance_date) DO NOTHING;

INSERT INTO examination
    (exam_id, exam_name, exam_date, total_marks, academic_term, class_id)
VALUES
    (501, 'First Term Exam', '2026-03-10', 100, 'First Term', 1),
    (502, 'First Term Exam', '2026-03-12', 100, 'First Term', 2),
    (503, 'Mid Term Exam', '2026-06-15', 100, 'Second Term', 3),
    (504, 'Final Exam', '2026-11-10', 100, 'Final Term', 4),
    (505, 'Final Exam', '2026-11-15', 100, 'Final Term', 5)
ON CONFLICT (exam_id) DO NOTHING;

INSERT INTO subject_assignment (assignment_id, class_id, subject_id, teacher_id) VALUES
    (801, 1, 301, 201), (802, 2, 302, 202), (803, 3, 303, 203),
    (804, 4, 304, 204), (805, 5, 305, 205)
ON CONFLICT (assignment_id) DO NOTHING;

INSERT INTO result
    (result_id, student_id, exam_id, subject_id, marks_obtained, grade, gpa, remarks)
VALUES
    (601, 2211120, 501, 301, 85.00, 'A', 4.00, 'Excellent'),
    (602, 2321121, 502, 302, 78.00, 'A-', 3.70, 'Very Good'),
    (603, 2431122, 503, 303, 72.00, 'A-', 3.70, 'Very Good'),
    (604, 2511123, 504, 304, 90.00, 'A+', 5.00, 'Outstanding'),
    (605, 2521124, 505, 305, 65.00, 'B', 3.00, 'Good')
ON CONFLICT (result_id) DO NOTHING;

INSERT INTO fee_payment
    (payment_id, student_id, fee_type, amount, payment_date, payment_status)
VALUES
    (701, 2211120, 'Tuition Fee', 5000.00, '2026-01-05', 'Paid'),
    (702, 2321121, 'Admission Fee', 3000.00, '2026-01-06', 'Paid'),
    (703, 2431122, 'Tuition Fee', 5000.00, '2026-02-05', 'Pending'),
    (704, 2511123, 'Exam Fee', 1500.00, '2026-03-01', 'Paid'),
    (705, 2521124, 'Tuition Fee', 5000.00, '2026-04-05', 'Unpaid')
ON CONFLICT (payment_id) DO NOTHING;

INSERT INTO exam_log
    (exam_id, exam_name, exam_date, total_marks, academic_term, class_id, deletion_datetime)
VALUES
    (501, 'First Term Exam', '2026-03-10', 100, 'First Term', 1, '2026-03-15 10:30:00+00'),
    (502, 'First Term Exam', '2026-03-12', 100, 'First Term', 2, '2026-03-16 11:00:00+00'),
    (503, 'Mid Term Exam', '2026-06-15', 100, 'Second Term', 3, '2026-06-20 12:15:00+00'),
    (504, 'Final Exam', '2026-11-10', 100, 'Final Term', 4, '2026-11-20 09:30:00+00'),
    (505, 'Final Exam', '2026-11-15', 100, 'Final Term', 5, '2026-11-21 14:00:00+00')
ON CONFLICT (exam_id, deletion_datetime) DO NOTHING;

INSERT INTO app_user (username, email, password_hash, role, teacher_id, student_id) VALUES
    ('demo_admin', 'admin@example.test', '$2b$10$j8DOy4SPp6h2K9I/5RDs0.NxLUppCJM0Mh1TPfaO/4Qd1BIu884Ki', 'admin', NULL, NULL),
    ('demo_teacher', 'teacher@example.test', '$2b$10$cjkBl9Ltdh0ZbscHJLzyYe/mGxDRHqLlX6gs/wkJMOf8WbIovnD0S', 'teacher', 4567, NULL),
    ('demo_student', 'student@example.test', '$2b$10$OXKdjJljKfdIwlUqjUvkt.cl2rpgyDPmb4abt72GoVtaQS1dfAoN.', 'student', NULL, 2211120)
ON CONFLICT (username) DO NOTHING;
