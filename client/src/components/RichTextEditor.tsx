import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  testId?: string;
  dir?: "ltr" | "rtl";
}

const NAVY_BLUE = "#1B3A5C";
const GOLDEN_MUSTARD = "#C5A136";

const modules = {
  toolbar: [
    [{ header: [2, 3, false] }],
    ["bold", "italic", "underline"],
    [{ color: [NAVY_BLUE, GOLDEN_MUSTARD, "#000000", "#555555", "#8B1A3A", "#ffffff"] }],
    [{ list: "ordered" }, { list: "bullet" }],
    [{ align: [] }],
    ["link"],
    ["clean"],
  ],
};

const formats = [
  "header", "bold", "italic", "underline",
  "color", "list", "align", "link",
];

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
