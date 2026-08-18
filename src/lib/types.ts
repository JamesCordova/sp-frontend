export type SchoolRole = { school_id: string; role: "ADMIN" | "TEACHER" | "PARENT" };

export type FamilyMembership = {
  family_id: string;
  family_member_id: string;
  family_role: "OWNER" | "ADMIN" | "MEMBER";
  relationship: string;
};

export type TeacherClassroomRef = {
  classroom_id: string;
  name: string;
  grade: string;
  section: string | null;
};

export type Me = {
  id: string;
  full_name: string;
  email: string | null;
  school_roles: SchoolRole[];
  family_memberships: FamilyMembership[];
  teacher_classrooms: TeacherClassroomRef[];
};

export type School = { id: string; name: string; code: string };

export type AcademicYear = {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  status: string;
};

export type FamilyMember = {
  id: string;
  family_id: string;
  user_id: string;
  relationship_label: string;
  family_role: "OWNER" | "ADMIN" | "MEMBER";
  status: string;
};

export type Family = {
  id: string;
  school_id: string;
  name: string;
  status: string;
  members: FamilyMember[];
};

export type FamilyStudent = {
  id: string;
  family_id: string;
  student_id: string;
  relationship_type: string;
  status: "PENDING" | "VERIFIED" | "REJECTED" | "INACTIVE";
  student_code: string;
  first_name: string;
  last_name: string;
};

export type Authorization = {
  id: string;
  family_member_id: string;
  student_id: string;
  authorized: boolean;
  status: string;
};

export type Invitation = { id: string; expires_at: string; status: string; token: string };

export type PickupSession = {
  id: string;
  session_date: string;
  start_time: string;
  end_time: string | null;
  status: "OPEN" | "CLOSED" | "CANCELLED";
};

export type PickupRequest = {
  id: string;
  pickup_session_id: string;
  student_id: string;
  requested_by_member_id: string;
  intended_collector_member_id: string;
  turn_number: number | null;
  status: "PENDING" | "QUEUED" | "CALLED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "REJECTED";
  requested_at: string;
  called_at: string | null;
};

export type PickupRequestQueueItem = {
  id: string;
  turn_number: number | null;
  status: PickupRequest["status"];
  requested_at: string;
  called_at: string | null;
  student_id: string;
  student_name: string;
  requested_by_member_id: string;
  requested_by_name: string;
  intended_collector_member_id: string;
  intended_collector_name: string;
};

export type PickupDelivery = {
  id: string;
  pickup_request_id: string;
  student_id: string;
  collector_member_id: string;
  verification_method: "DIGITAL_REQUEST" | "MANUAL_IDENTITY_CHECK" | "QR";
  status: "DELIVERED" | "REJECTED" | "MANUAL";
  delivered_at: string;
  observation: string | null;
};

export type Classroom = {
  id: string;
  academic_year_id: string;
  name: string;
  grade: string;
  section: string | null;
  status: string;
};

export type Student = {
  id: string;
  school_id: string;
  student_code: string;
  first_name: string;
  last_name: string;
  status: string;
};

export type SchoolUserRoleItem = {
  id: string;
  user_id: string;
  email: string | null;
  full_name: string;
  role: "ADMIN" | "TEACHER" | "PARENT";
  status: string;
};

export type PendingFamilyStudent = {
  id: string;
  family_id: string;
  family_name: string;
  student_id: string;
  student_name: string;
  relationship_type: string;
  status: string;
  created_at: string;
};
