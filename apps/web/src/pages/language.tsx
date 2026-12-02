import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { language, LANGUAGES, setLanguage, t, type Language } from "@/lib/i18n";

export function LanguagePage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.nav.language}</CardTitle>
        <CardDescription>{t.language.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Select value={language} onValueChange={(value) => setLanguage(value as Language)}>
          <SelectTrigger aria-label={t.nav.language} className="w-full sm:w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectGroup>
              {LANGUAGES.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </CardContent>
    </Card>
  );
}
