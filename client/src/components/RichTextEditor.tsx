import { useMemo } from "react";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  testId?: string;
  dir?: "ltr" | "rtl";
}

const modules = {
  toolbar: [
    [{ header: [2, 3, false] }],
    ["bold", "italic", "underline"],
    [{ list: "ordered" }, { list: "bullet" }],
    ["link"],
    ["clean"],
  ],
};

const formats = ["header", "bold", "italic", "underline", "list", "link"];

export default function RichTextEditor({ value, onChange, testId, dir }: RichTextEditorProps) {
  return (
    <div data-testid={testId} dir={dir || "ltr"} className="rich-text-editor">
      <ReactQuill
        theme="snow"
        value={value || ""}
        onChange={onChange}
        modules={modules}
        formats={formats}
        placeholder={dir === "rtl" ? "أدخل تفاصيل المنتج..." : "Enter product details..."}
      />
    </div>
  );
}
