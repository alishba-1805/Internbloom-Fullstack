export type InternshipField =
  | "Software Development" | "Cybersecurity" | "Data Science and AI"
  | "UI/UX Design" | "Marketing" | "Business and Finance";

export type City = "Islamabad" | "Rawalpindi" | "Lahore" | "Karachi";
export type WorkMode = "Remote" | "On-site" | "Hybrid";

export interface NavLink {
  href: string;
  label: string;
}
