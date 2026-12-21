export type Section = {
  id: string;
  title: string;
  text?: string;
  steps?: string[];
  bullets?: string[];
  note?: string;
  diagram?: "client" | "architecture" | "data";
  links?: { target: string; label: string }[];
};

export type Topic = {
  slug: string;
  title: string;
  intro: string;
  sections: Section[];
};
