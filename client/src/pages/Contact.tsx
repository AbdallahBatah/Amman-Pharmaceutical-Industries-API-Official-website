import { useI18n } from "@/lib/i18n";
import SEOHead from "@/components/SEOHead";
import PageHero from "@/components/ui/PageHero";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { MapPin, Phone, Mail, Building2, Briefcase, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function Contact() {
  const { t, lang } = useI18n();
  const { toast } = useToast();
  const [formData, setFormData] = useState({ name: "", email: "", subject: "", message: "" });

  const mutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await apiRequest("POST", "/api/contact", data);
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: lang === "en" ? "Message Sent" : "تم إرسال الرسالة",
        description: lang === "en"
          ? "Thank you for contacting us. We will get back to you soon."
          : "شكرًا لتواصلك معنا. سنعود إليك قريبًا.",
      });
      setFormData({ name: "", email: "", subject: "", message: "" });
    },
    onError: () => {
      toast({
        title: lang === "en" ? "Error" : "خطأ",
        description: lang === "en"
          ? "Failed to send message. Please try again."
          : "فشل في إرسال الرسالة. يرجى المحاولة مرة أخرى.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(formData);
  };

  return (
    <div>
      <SEOHead title={lang === "ar" ? "اتصل بنا" : "Contact Us"} description="Get in touch with Amman Pharmaceutical Industries. Visit us in Amman, Jordan or reach out online." />
      <PageHero
        title={t("contact.title")}
        subtitle={
          lang === "en"
            ? "Get in touch with our team"
            : "تواصل مع فريقنا"
        } pageKey="contact"
      />

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-2 gap-12">
            <div className="space-y-6">
              <Card className="p-6" data-testid="card-factory-contact">
                <div className="flex items-start gap-4">
                  <div className="h-10 w-10 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                    <Building2 className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-bold mb-1">{t("contact.factory")}</h3>
                    <p className="text-sm text-muted-foreground mb-3">{t("contact.factoryAddr")}</p>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Phone className="h-3.5 w-3.5" />
                      <span dir="ltr">+962 6 4023072</span>
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-6" data-testid="card-sales-contact">
                <div className="flex items-start gap-4">
                  <div className="h-10 w-10 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                    <MapPin className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-bold mb-1">{t("contact.sales")}</h3>
                    <p className="text-sm text-muted-foreground mb-3">{t("contact.salesAddr")}</p>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Phone className="h-3.5 w-3.5" />
                      <span dir="ltr">+962 6 5827051</span>
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-6" data-testid="card-bd-contact">
                <div className="flex items-start gap-4">
                  <div className="h-10 w-10 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                    <Briefcase className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-bold mb-1">{t("contact.bd")}</h3>
                    <div className="space-y-2 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5" />
                        <a href="mailto:BD@ammanpharma.com">BD@ammanpharma.com</a>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5" />
                        <span dir="ltr">+962 6 4023072</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-6" data-testid="card-hr-contact">
                <div className="flex items-start gap-4">
                  <div className="h-10 w-10 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                    <Users className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-bold mb-1">{t("contact.hr")}</h3>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Mail className="h-3.5 w-3.5" />
                      <a href="mailto:hr@ammanpharma.com">hr@ammanpharma.com</a>
                    </div>
                  </div>
                </div>
              </Card>
            </div>

            <Card className="p-8" data-testid="card-contact-form">
              <h2 className="text-xl font-bold mb-6">{t("contact.sendMessage")}</h2>
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <Label htmlFor="name">{t("contact.name")}</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    data-testid="input-name"
                  />
                </div>
                <div>
                  <Label htmlFor="email">{t("contact.email")}</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                    data-testid="input-email"
                  />
                </div>
                <div>
                  <Label htmlFor="subject">{t("contact.subject")}</Label>
                  <Input
                    id="subject"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    required
                    data-testid="input-subject"
                  />
                </div>
                <div>
                  <Label htmlFor="message">{t("contact.message")}</Label>
                  <Textarea
                    id="message"
                    rows={5}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    required
                    data-testid="input-message"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={mutation.isPending} data-testid="button-send-message">
                  {mutation.isPending
                    ? (lang === "en" ? "Sending..." : "جاري الإرسال...")
                    : t("contact.send")}
                </Button>
              </form>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
