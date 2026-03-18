import { useI18n } from "@/lib/i18n";
import SEOHead from "@/components/SEOHead";
import PageHero from "@/components/ui/PageHero";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Shield, Phone, Mail, AlertTriangle, CheckCircle2, Lock, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

const NOTES_MAX = 180;

const COUNTRIES = [
  "Afghanistan","Albania","Algeria","Andorra","Angola","Antigua and Barbuda","Argentina","Armenia","Australia","Austria",
  "Azerbaijan","Bahamas","Bahrain","Bangladesh","Barbados","Belarus","Belgium","Belize","Benin","Bhutan",
  "Bolivia","Bosnia and Herzegovina","Botswana","Brazil","Brunei","Bulgaria","Burkina Faso","Burundi","Cabo Verde","Cambodia",
  "Cameroon","Canada","Central African Republic","Chad","Chile","China","Colombia","Comoros","Congo","Costa Rica",
  "Croatia","Cuba","Cyprus","Czech Republic","Denmark","Djibouti","Dominica","Dominican Republic","Ecuador","Egypt",
  "El Salvador","Equatorial Guinea","Eritrea","Estonia","Eswatini","Ethiopia","Fiji","Finland","France","Gabon",
  "Gambia","Georgia","Germany","Ghana","Greece","Grenada","Guatemala","Guinea","Guinea-Bissau","Guyana",
  "Haiti","Honduras","Hungary","Iceland","India","Indonesia","Iran","Iraq","Ireland","Israel",
  "Italy","Jamaica","Japan","Jordan","Kazakhstan","Kenya","Kiribati","Korea (North)","Korea (South)","Kuwait",
  "Kyrgyzstan","Laos","Latvia","Lebanon","Lesotho","Liberia","Libya","Liechtenstein","Lithuania","Luxembourg",
  "Madagascar","Malawi","Malaysia","Maldives","Mali","Malta","Marshall Islands","Mauritania","Mauritius","Mexico",
  "Micronesia","Moldova","Monaco","Mongolia","Montenegro","Morocco","Mozambique","Myanmar","Namibia","Nauru",
  "Nepal","Netherlands","New Zealand","Nicaragua","Niger","Nigeria","North Macedonia","Norway","Oman","Pakistan",
  "Palau","Palestine","Panama","Papua New Guinea","Paraguay","Peru","Philippines","Poland","Portugal","Qatar",
  "Romania","Russia","Rwanda","Saint Kitts and Nevis","Saint Lucia","Saint Vincent and the Grenadines","Samoa","San Marino",
  "Sao Tome and Principe","Saudi Arabia","Senegal","Serbia","Seychelles","Sierra Leone","Singapore","Slovakia","Slovenia",
  "Solomon Islands","Somalia","South Africa","South Sudan","Spain","Sri Lanka","Sudan","Suriname","Sweden","Switzerland",
  "Syria","Taiwan","Tajikistan","Tanzania","Thailand","Timor-Leste","Togo","Tonga","Trinidad and Tobago","Tunisia",
  "Turkey","Turkmenistan","Tuvalu","Uganda","Ukraine","United Arab Emirates","United Kingdom","United States","Uruguay","Uzbekistan",
  "Vanuatu","Vatican City","Venezuela","Vietnam","Yemen","Zambia","Zimbabwe",
];

export default function Safety() {
  const { t, lang } = useI18n();
  const { toast } = useToast();
  const [submitted, setSubmitted] = useState(false);

  const [form, setForm] = useState({
    firstName: "",
    country: "",
    email: "",
    phone: "",
    medicineName: "",
    batchNumber: "",
    sideEffect: "",
    notes: "",
  });

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/safety-reports", form);
      return res.json();
    },
    onSuccess: () => {
      setSubmitted(true);
    },
    onError: () => {
      toast({
        title: lang === "en" ? "Error" : "خطأ",
        description: lang === "en"
          ? "Failed to submit report. Please try again."
          : "فشل في إرسال التقرير. يرجى المحاولة مرة أخرى.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.firstName || !form.country || !form.email || !form.phone) {
      toast({
        title: lang === "en" ? "Required Fields" : "حقول مطلوبة",
        description: lang === "en"
          ? "Please fill in all required fields."
          : "يرجى ملء جميع الحقول المطلوبة.",
        variant: "destructive",
      });
      return;
    }
    mutation.mutate();
  };

  return (
    <div>
      <SEOHead title={lang === "ar" ? "اليقظة الدوائية" : "Pharmacovigilance & Safety"} description="Report adverse drug reactions and learn about API's pharmacovigilance and drug safety commitment." />
      <PageHero
        title={lang === "en" ? "Pharmacovigilance" : "اليقظة الدوائية"}
        subtitle={
          lang === "en"
            ? "Patient safety and drug vigilance — ensuring the safe use of our pharmaceutical products"
            : "سلامة المريض واليقظة الدوائية — ضمان الاستخدام الآمن لمنتجاتنا الدوائية"
        } pageKey="safety"
      />

      <section className="py-16 sm:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="space-y-6 mb-14">
            <div className="flex items-start gap-4">
              <Shield className="h-8 w-8 text-primary shrink-0 mt-1" />
              <div>
                <h2 className="text-xl font-bold mb-3" data-testid="text-pv-title">
                  {lang === "en"
                    ? "About Pharmacovigilance at API"
                    : "حول اليقظة الدوائية في الشركة"}
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-4" data-testid="text-pv-intro">
                  {lang === "en"
                    ? "Amman Pharmaceutical Industries (API), established in 1989, is committed to the highest standards of drug safety. Pharmacovigilance, as defined by the World Health Organization (WHO), is \"the science and activities relating to the detection, assessment, understanding and prevention of adverse effects or any other drug-related problems.\""
                    : "شركة عمّان للصناعات الدوائية (API)، التي تأسست عام 1989، ملتزمة بأعلى معايير سلامة الأدوية. اليقظة الدوائية، كما عرّفتها منظمة الصحة العالمية، هي \"العلم والأنشطة المتعلقة بالكشف عن الآثار الضارة أو أي مشاكل أخرى متعلقة بالأدوية وتقييمها وفهمها والوقاية منها.\""}
                </p>
                <p className="text-muted-foreground leading-relaxed" data-testid="text-pv-commitment">
                  {lang === "en"
                    ? "API is committed to providing quality pharmaceutical products and ensuring the effective implementation of the Pharmacovigilance (PV) system. Our dedicated safety team continuously monitors the safety profile of all our products and ensures compliance with international regulatory requirements."
                    : "تلتزم API بتقديم منتجات دوائية عالية الجودة وضمان التنفيذ الفعال لنظام اليقظة الدوائية (PV). يراقب فريق السلامة المتخصص لدينا باستمرار ملف سلامة جميع منتجاتنا ويضمن الامتثال للمتطلبات التنظيمية الدولية."}
                </p>
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-5 mb-14">
            <Card className="p-6 border-primary/20 bg-gradient-to-br from-primary/5 to-transparent" data-testid="card-contact-jordan">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Phone className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-lg">
                    {lang === "en" ? "Jordan Office" : "مكتب الأردن"}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {lang === "en" ? "Emergency Contact" : "الاتصال في حالات الطوارئ"}
                  </p>
                </div>
              </div>
              <div className="space-y-2.5 text-sm">
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                  <span dir="ltr" data-testid="text-jordan-phone">+962 6 4023072 Ext. 300</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                  <a href="mailto:Qppv@ammanpharma.com" className="text-primary hover:underline" data-testid="link-jordan-email">
                    Qppv@ammanpharma.com
                  </a>
                </div>
              </div>
            </Card>

            <Card className="p-6 border-primary/20 bg-gradient-to-br from-primary/5 to-transparent" data-testid="card-contact-ksa">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Phone className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-lg">
                    {lang === "en" ? "KSA Office" : "مكتب المملكة العربية السعودية"}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {lang === "en" ? "Emergency Contact" : "الاتصال في حالات الطوارئ"}
                  </p>
                </div>
              </div>
              <div className="space-y-2.5 text-sm">
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                  <span dir="ltr" data-testid="text-ksa-phone">+966 54 074 1150</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                  <a href="mailto:Ghadah.Alotaibi@ammanpharma.com" className="text-primary hover:underline" data-testid="link-ksa-email">
                    Ghadah.Alotaibi@ammanpharma.com
                  </a>
                </div>
              </div>
            </Card>
          </div>

          <Card className="p-6 sm:p-8" data-testid="card-report-form">
            <div className="flex items-center gap-3 mb-6">
              <AlertTriangle className="h-6 w-6 text-primary" />
              <h2 className="text-xl font-bold">
                {lang === "en" ? "Adverse Event Reporting Form" : "نموذج الإبلاغ عن الأحداث الضائرة"}
              </h2>
            </div>

            <Alert className="mb-6 border-primary/20 bg-primary/5" data-testid="alert-confidentiality">
              <Lock className="h-4 w-4 text-primary" />
              <AlertDescription className="text-sm leading-relaxed">
                {lang === "en"
                  ? "Please note that Reporter's and patient's identity are held in strict confidence and protected to the fullest extent of the law. Personal information will only be used for pharmacovigilance purposes and will not be shared with unauthorized third parties."
                  : "يرجى العلم أن هوية المُبلّغ والمريض تُحفظ بسرية تامة وتُحمى إلى أقصى حد يسمح به القانون. لن تُستخدم المعلومات الشخصية إلا لأغراض اليقظة الدوائية ولن تُشارك مع أطراف ثالثة غير مُصرّح لها."}
              </AlertDescription>
            </Alert>

            {submitted ? (
              <div className="text-center py-12" data-testid="form-success">
                <CheckCircle2 className="h-16 w-16 text-green-600 mx-auto mb-4" />
                <h3 className="text-lg font-bold mb-2">
                  {lang === "en"
                    ? "Report Received Successfully"
                    : "تم استلام التقرير بنجاح"}
                </h3>
                <p className="text-muted-foreground max-w-md mx-auto">
                  {lang === "en"
                    ? "Your report has been received. Our safety team will review it immediately. Thank you for helping us ensure patient safety."
                    : "تم استلام تقريرك. سيراجعه فريق السلامة لدينا فورًا. شكرًا لمساعدتنا في ضمان سلامة المرضى."}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <Label htmlFor="firstName" className="text-sm font-medium">
                    {lang === "en" ? "First Name" : "الاسم الأول"} <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="firstName"
                    value={form.firstName}
                    onChange={(e) => setForm(f => ({ ...f, firstName: e.target.value }))}
                    required
                    className="mt-1.5"
                    data-testid="input-safety-firstname"
                  />
                </div>

                <div>
                  <Label htmlFor="country" className="text-sm font-medium">
                    {lang === "en" ? "Country" : "البلد"} <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={form.country}
                    onValueChange={(val) => setForm(f => ({ ...f, country: val }))}
                  >
                    <SelectTrigger className="mt-1.5" data-testid="select-safety-country">
                      <SelectValue placeholder={lang === "en" ? "Select country..." : "اختر البلد..."} />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      {COUNTRIES.map((c) => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="email" className="text-sm font-medium">
                    {lang === "en" ? "Email Address" : "البريد الإلكتروني"} <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))}
                    required
                    className="mt-1.5"
                    data-testid="input-safety-email"
                  />
                </div>

                <div>
                  <Label htmlFor="phone" className="text-sm font-medium">
                    {lang === "en" ? "Phone Number" : "رقم الهاتف"} <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))}
                    required
                    className="mt-1.5"
                    data-testid="input-safety-phone"
                  />
                </div>

                <div>
                  <Label htmlFor="medicineName" className="text-sm font-medium">
                    {lang === "en" ? "Name of Medicine" : "اسم الدواء"}
                  </Label>
                  <Input
                    id="medicineName"
                    value={form.medicineName}
                    onChange={(e) => setForm(f => ({ ...f, medicineName: e.target.value }))}
                    className="mt-1.5"
                    data-testid="input-safety-medicine"
                  />
                </div>

                <div>
                  <Label htmlFor="batchNumber" className="text-sm font-medium">
                    {lang === "en" ? "Batch Number" : "رقم التشغيلة"}
                  </Label>
                  <Input
                    id="batchNumber"
                    value={form.batchNumber}
                    onChange={(e) => setForm(f => ({ ...f, batchNumber: e.target.value }))}
                    className="mt-1.5"
                    data-testid="input-safety-batch"
                  />
                </div>

                <div>
                  <Label htmlFor="sideEffect" className="text-sm font-medium">
                    {lang === "en" ? "Side Effect" : "الأعراض الجانبية"}
                  </Label>
                  <Textarea
                    id="sideEffect"
                    value={form.sideEffect}
                    onChange={(e) => setForm(f => ({ ...f, sideEffect: e.target.value }))}
                    rows={3}
                    className="mt-1.5"
                    data-testid="input-safety-sideeffect"
                  />
                </div>

                <div>
                  <Label htmlFor="notes" className="text-sm font-medium">
                    {lang === "en" ? "Additional Notes" : "ملاحظات إضافية"}
                  </Label>
                  <Textarea
                    id="notes"
                    value={form.notes}
                    onChange={(e) => {
                      if (e.target.value.length <= NOTES_MAX) {
                        setForm(f => ({ ...f, notes: e.target.value }));
                      }
                    }}
                    rows={3}
                    className="mt-1.5"
                    data-testid="input-safety-notes"
                  />
                  <p className="text-xs text-muted-foreground mt-1 text-right" dir="ltr" data-testid="text-notes-counter">
                    {form.notes.length}/{NOTES_MAX}
                  </p>
                </div>

                <Button
                  type="submit"
                  className="w-full gap-2"
                  disabled={mutation.isPending}
                  data-testid="button-safety-submit"
                >
                  {mutation.isPending ? (
                    <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  {lang === "en" ? "Submit Safety Report" : "إرسال تقرير السلامة"}
                </Button>
              </form>
            )}
          </Card>
        </div>
      </section>
    </div>
  );
}
