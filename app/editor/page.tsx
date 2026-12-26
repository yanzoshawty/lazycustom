import type { Metadata } from "next";
import { Editor } from "@/components/Editor";

export const metadata: Metadata = {
  title: "Editor | CSS LAZY",
};

export default function EditorPage() {
  return <Editor />;
}
