export const cvMaxBytes = 2 * 1024 * 1024;

export type ProfileDraft = {
  name: string;
  university: string;
  degree: string;
  semester: string;
};

export type CvSuggestions = Partial<ProfileDraft>;
