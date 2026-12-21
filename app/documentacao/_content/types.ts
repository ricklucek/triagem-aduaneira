export type Participant = "Pessoa" | "Interface" | "API" | "PostgreSQL";
export type Exchange = [from: Participant, to: Participant, message: string];

export type Section = {
  id: string;
  title: string;
  text?: string;
  steps?: string[];
  bullets?: string[];
  note?: string;
  diagram?: "client" | "architecture" | "data";
  sequence?: Exchange[];
  links?: { target: string; label: string }[];
};

export type Topic = {
  slug: string;
  title: string;
  intro: string;
  sections: Section[];
};
