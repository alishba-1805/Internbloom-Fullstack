import type { City, InternshipField, WorkMode } from "@/types";

export interface Internship {
  id: string;
  title: string;
  companyId: string;
  field: InternshipField;
  location: City;
  workMode: WorkMode;
  duration: string;
  stipend: number;
  postedDate: string;
  deadline: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  skills: string[];
}

export interface Company {
  id: string;
  name: string;
  industry: string;
  location: City;
  logo: string;
  description: string;
  culture: string;
}
