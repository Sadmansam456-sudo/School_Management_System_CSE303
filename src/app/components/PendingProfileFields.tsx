"use client";

import { useState } from "react";

type SchoolClass = {
  class_id: number;
  class_name: string;
  section: string;
  academic_year: string;
};

export function PendingProfileFields({
  classes,
  includeAccountFields = false,
}: {
  classes: SchoolClass[];
  includeAccountFields?: boolean;
}) {
  const [role, setRole] = useState("student");

  return (
    <>
      {includeAccountFields && (
        <>
          <div className="field">
            <label htmlFor="username">Username</label>
            <input id="username" name="username" minLength={3} maxLength={32} required />
          </div>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" maxLength={100} required />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" minLength={12} maxLength={72} required />
          </div>
        </>
      )}

      <div className="field">
        <label htmlFor="role">Account role</label>
        <select id="role" name="role" value={role} onChange={(event) => setRole(event.target.value)} required>
          <option value="student">Student</option>
          <option value="teacher">Teacher</option>
        </select>
      </div>

      <div className="field field-wide">
        <label htmlFor="full_name">Full name</label>
        <input id="full_name" name="full_name" maxLength={100} required />
      </div>

      {role === "student" ? (
        <>
          <div className="field">
            <label htmlFor="dob">Date of birth</label>
            <input id="dob" name="dob" type="date" required />
          </div>
          <div className="field">
            <label htmlFor="gender">Gender</label>
            <select id="gender" name="gender" defaultValue="" required>
              <option value="" disabled>Choose</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="field field-wide">
            <label htmlFor="address">Address</label>
            <input id="address" name="address" maxLength={250} required />
          </div>
          <div className="field">
            <label htmlFor="guardian_name">Guardian name</label>
            <input id="guardian_name" name="guardian_name" maxLength={100} required />
          </div>
          <div className="field">
            <label htmlFor="guardian_phone">Guardian phone</label>
            <input id="guardian_phone" name="guardian_phone" maxLength={20} required />
          </div>
          <div className="field">
            <label htmlFor="admission_date">Admission date</label>
            <input id="admission_date" name="admission_date" type="date" required />
          </div>
          <div className="field">
            <label htmlFor="status">Status</label>
            <select id="status" name="status" defaultValue="Active">
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Graduated">Graduated</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="class_id">Class</label>
            <select id="class_id" name="class_id" defaultValue="">
              <option value="">Not assigned</option>
              {classes.map((schoolClass) => (
                <option key={schoolClass.class_id} value={schoolClass.class_id}>
                  {schoolClass.class_name} · {schoolClass.section} ({schoolClass.academic_year})
                </option>
              ))}
            </select>
          </div>
        </>
      ) : (
        <>
          <div className="field">
            <label htmlFor="joining_date">Joining date</label>
            <input id="joining_date" name="joining_date" type="date" required />
          </div>
          <div className="field">
            <label htmlFor="qualification">Qualification</label>
            <input id="qualification" name="qualification" maxLength={100} />
          </div>
          <div className="field">
            <label htmlFor="specialization">Specialization</label>
            <input id="specialization" name="specialization" maxLength={100} />
          </div>
          <div className="field">
            <label htmlFor="phone_number">Phone number</label>
            <input id="phone_number" name="phone_number" maxLength={20} />
          </div>
        </>
      )}
    </>
  );
}
