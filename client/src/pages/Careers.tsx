import { useI18n } from "@/lib/i18n";
import SEOHead from "@/components/SEOHead";
import PageHero from "@/components/ui/PageHero";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Users, Heart, GraduationCap, Shield, Mail, Phone, Upload, CheckCircle2, FileText, Briefcase } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useState, useRef } from "react";
import { useMutation } from "@tanstack/react-query";

const JOB_ROLES = [
  { value: "Marketing", en: "Marketing", ar: "التسويق" },
  { value: "Sales", en: "Sales", ar: "المبيعات" },
  { value: "Production", en: "Production", ar: "الإنتاج" },
  { value: "Encapsulation", en: "Encapsulation", ar: "التغليف" },
  { value: "Information Technology", en: "Information Technology", ar: "تكنولوجيا المعلومات" },
];

const NOTES_MAX = 180;

export default function Careers() {
  const { t, lang } = useI18n();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [submitted, setSubmitted] = useState(false);

  const [form, setForm] = useState({
    firstName: "",
    email: "",
    phone: "",
    jobRole: "",
    notes: "",
  });
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      formData.append("firstName", form.firstName);
      formData.append("email", form.email);
      formData.append("phone", form.phone);
      formData.append("jobRole", form.jobRole);
      formData.append("notes", form.notes);
      if (cvFile) formData.append("cv", cvFile);

      const res = await fetch("/api/job-applications", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to submit");
      }
      return res.json();
    },
    onSuccess: () => {
      setSubmitted(true);
      setForm({ firstName: "", email: "", phone: "", jobRole: "", notes: "" });
      setCvFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    },
    onError: (error: Error) => {
      toast({
        title: lang === "en" ? "Error" : "خطأ",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setFileError("");
    if (!file) {
      setCvFile(null);
      return;
    }
    const allowed = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    if (!allowed.includes(file.type)) {
      setFileError(lang === "en" ? "Only PDF and DOCX files are allowed" : "يُسمح فقط بملفات PDF و DOCX");
      setCvFile(null);
      e.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFileError(lang === "en" ? "File size must be under 5MB" : "حجم الملف يجب أن يكون أقل من 5 ميغابايت");
      setCvFile(null);
      e.target.value = "";
      return;
    }
    setCvFile(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cvFile) {
      setFileError(lang === "en" ? "Please upload your CV" : "يرجى تحميل سيرتك الذاتية");
      return;
    }
    mutation.mutate();
  };

  const benefits = [
    {
      icon: GraduationCap,
      en: "Training & Development",
      enDesc: "Investing in education, training and development to constantly develop skills and experience.",
      ar: "التدريب والتطوير",
      arDesc: "الاستثمار في التعليم والتدريب والتطوير لتطوير المهارات والخبرات باستمرار.",
    },
    {
      icon: Shield,
      en: "Health & Safety",
      enDesc: "Ensuring the health and safety of all employees with benefits that exceed labor law requirements.",
      ar: "الصحة والسلامة",
      arDesc: "ضمان صحة وسلامة جميع الموظفين مع مزايا تتجاوز متطلبات قانون العمل.",
    },
    {
      icon: Users,
      en: "Equality & Inclusion",
      enDesc: "More than 60% of our workforce is made up of hard working women. We are advocates for equality.",
      ar: "المساواة والشمول",
      arDesc: "أكثر من 60% من القوى العاملة لدينا من النساء المجتهدات. نحن مناصرون للمساواة.",
    },
    {
      icon: Heart,
      en: "Community Impact",
      enDesc: "Active contributor to economic, environmental, and humanitarian initiatives that improve quality of life.",
      ar: "التأثير المجتمعي",
      arDesc: "مساهم نشط في المبادرات الاقتصادية والبيئية والإنسانية التي تحسن جودة الحياة.",
    },
  ];

  return (
    <div>
      <SEOHead title={lang === "ar" ? "الوظائف" : "Careers"} description="Join Amman Pharmaceutical Industries. Explore career opportunities in pharmaceutical manufacturing and innovation." />
      <PageHero
        title={t("careers.title")}
        subtitle={
          lang === "en"
            ? "Join a team pioneering pharmaceutical excellence"
            : "انضم إلى فريق رائد في التميز الدوائي"
        } pageKey="careers"
      />

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-4xl mb-14">
            <p className="text-lg text-muted-foreground leading-relaxed mb-6" data-testid="text-careers-intro">
              {lang === "en"
                ? "Healthy organizational culture and internal corporate environment is essential for achieving high levels of productivity and employee engagement which are needed for strong strategic growth. Active people empowerment and engagement is considered a philosophy of ours which promotes trust, respect, and knowledge sharing within our organization."
                : "الثقافة التنظيمية الصحية والبيئة المؤسسية الداخلية ضرورية لتحقيق مستويات عالية من الإنتاجية ومشاركة الموظفين اللازمة للنمو الاستراتيجي القوي."}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-6 mb-14">
            {benefits.map((b, i) => (
              <Card key={i} className="p-6" data-testid={`card-benefit-${i}`}>
                <b.icon className="h-8 w-8 text-primary mb-4" />
                <h3 className="font-bold text-lg mb-2">{lang === "ar" ? b.ar : b.en}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {lang === "ar" ? b.arDesc : b.enDesc}
                </p>
              </Card>
            ))}
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold mb-2" data-testid="text-join-heading">
              {lang === "en" ? "Join Our Family" : "انضم إلى عائلتنا"}
            </h2>
            <p className="text-muted-foreground max-w-2xl" data-testid="text-join-intro">
              {lang === "en"
                ? "To join our family at Amman Pharmaceutical Industries, please explore open job vacancies or submit your data below."
                : "للانضمام إلى عائلتنا في شركة عمّان للصناعات الدوائية، يرجى استكشاف الوظائف الشاغرة أو تقديم بياناتك أدناه."}
            </p>
          </div>

          <div className="grid lg:grid-cols-5 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <Card className="p-6" data-testid="card-hr-contact">
                <div className="flex items-center gap-3 mb-5">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Briefcase className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="font-bold text-lg">
                    {lang === "en" ? "HR Contact" : "التواصل مع الموارد البشرية"}
                  </h3>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-primary shrink-0" />
                    <a href="mailto:hr@ammanpharma.com" className="text-sm hover:text-primary transition-colors" data-testid="link-hr-email">
                      hr@ammanpharma.com
                    </a>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-primary shrink-0" />
                    <span className="text-sm" dir="ltr" data-testid="text-hr-phone">+962 6 4023072</span>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t space-y-3">
                  <a href="mailto:hr@ammanpharma.com?subject=CV Submission" className="block">
                    <Button variant="outline" className="w-full gap-2 justify-start" data-testid="button-submit-cv">
                      <FileText className="h-4 w-4" />
                      {lang === "en" ? "Submit Your CV" : "أرسل سيرتك الذاتية"}
                    </Button>
                  </a>
                  <Button
                    variant="outline"
                    className="w-full gap-2 justify-start"
                    onClick={() => document.getElementById("application-form")?.scrollIntoView({ behavior: "smooth" })}
                    data-testid="button-career-opportunities"
                  >
                    <Briefcase className="h-4 w-4" />
                    {lang === "en" ? "Career Opportunities" : "فرص العمل"}
                  </Button>
                </div>
              </Card>
            </div>

            <div className="lg:col-span-3" id="application-form">
              {submitted ? (
                <Card className="p-10 text-center" data-testid="card-success">
                  <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-green-100 dark:bg-green-900/30 mb-5">
                    <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
                  </div>
                  <h3 className="text-xl font-bold mb-2" data-testid="text-success-title">
                    {lang === "en" ? "Application Submitted Successfully" : "تم تقديم الطلب بنجاح"}
                  </h3>
                  <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                    {lang === "en"
                      ? "Thank you for your interest in joining Amman Pharmaceutical Industries. Our HR team will review your application and contact you soon."
                      : "شكرًا لاهتمامك بالانضمام إلى شركة عمّان للصناعات الدوائية. سيراجع فريق الموارد البشرية طلبك وسيتواصل معك قريبًا."}
                  </p>
                  <Button onClick={() => setSubmitted(false)} data-testid="button-new-application">
                    {lang === "en" ? "Submit Another Application" : "تقديم طلب آخر"}
                  </Button>
                </Card>
              ) : (
                <Card className="p-6 sm:p-8" data-testid="card-application-form">
                  <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                    <Upload className="h-5 w-5 text-primary" />
                    {lang === "en" ? "Application Form" : "نموذج التقديم"}
                  </h3>
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                      <Label htmlFor="firstName" data-testid="label-first-name">
                        {lang === "en" ? "First Name" : "الاسم الأول"} <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="firstName"
                        value={form.firstName}
                        onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                        required
                        data-testid="input-first-name"
                        className="mt-1.5"
                      />
                    </div>

                    <div>
                      <Label htmlFor="email" data-testid="label-email">
                        {lang === "en" ? "Email Address" : "البريد الإلكتروني"} <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        required
                        data-testid="input-email"
                        className="mt-1.5"
                      />
                    </div>

                    <div>
                      <Label htmlFor="phone" data-testid="label-phone">
                        {lang === "en" ? "Phone Number" : "رقم الهاتف"} <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        required
                        data-testid="input-phone"
                        className="mt-1.5"
                      />
                    </div>

                    <div>
                      <Label htmlFor="cv" data-testid="label-cv">
                        {lang === "en" ? "Upload Your CV" : "تحميل سيرتك الذاتية"} <span className="text-destructive">*</span>
                      </Label>
                      <div className="mt-1.5">
                        <Input
                          id="cv"
                          type="file"
                          ref={fileInputRef}
                          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                          onChange={handleFileChange}
                          data-testid="input-cv"
                          className="file:mr-3 file:ml-0 file:px-3 file:py-1 file:rounded file:border-0 file:bg-primary/10 file:text-primary file:text-sm file:font-medium"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          {lang === "en" ? "PDF or DOCX, max 5MB" : "PDF أو DOCX، الحد الأقصى 5 ميغابايت"}
                        </p>
                        {cvFile && (
                          <p className="text-xs text-green-600 dark:text-green-400 mt-1" data-testid="text-file-selected">
                            {cvFile.name}
                          </p>
                        )}
                        {fileError && (
                          <p className="text-xs text-destructive mt-1" data-testid="text-file-error">{fileError}</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="jobRole" data-testid="label-job-role">
                        {lang === "en" ? "The Job You Want to Apply For" : "الوظيفة التي ترغب بالتقدم لها"} <span className="text-destructive">*</span>
                      </Label>
                      <Select
                        value={form.jobRole}
                        onValueChange={(val) => setForm({ ...form, jobRole: val })}
                        required
                      >
                        <SelectTrigger className="mt-1.5" data-testid="select-job-role">
                          <SelectValue placeholder={lang === "en" ? "Select a department" : "اختر قسمًا"} />
                        </SelectTrigger>
                        <SelectContent>
                          {JOB_ROLES.map((role) => (
                            <SelectItem key={role.value} value={role.value} data-testid={`option-${role.value.toLowerCase().replace(/\s/g, "-")}`}>
                              {lang === "ar" ? role.ar : role.en}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <Label htmlFor="notes" data-testid="label-notes">
                          {lang === "en" ? "Additional Notes" : "ملاحظات إضافية"}
                        </Label>
                        <span
                          className={`text-xs ${form.notes.length > NOTES_MAX ? "text-destructive" : "text-muted-foreground"}`}
                          data-testid="text-notes-counter"
                        >
                          {form.notes.length}/{NOTES_MAX}
                        </span>
                      </div>
                      <Textarea
                        id="notes"
                        value={form.notes}
                        onChange={(e) => {
                          if (e.target.value.length <= NOTES_MAX) {
                            setForm({ ...form, notes: e.target.value });
                          }
                        }}
                        rows={3}
                        data-testid="input-notes"
                        placeholder={lang === "en" ? "Any additional information..." : "أي معلومات إضافية..."}
                      />
                    </div>

                    <Button
                      type="submit"
                      className="w-full gap-2"
                      disabled={mutation.isPending || !form.jobRole}
                      data-testid="button-submit-application"
                    >
                      {mutation.isPending
                        ? (lang === "en" ? "Submitting..." : "جاري الإرسال...")
                        : (lang === "en" ? "Submit Application" : "تقديم الطلب")}
                      {!mutation.isPending && <Upload className="h-4 w-4" />}
                    </Button>
                  </form>
                </Card>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
