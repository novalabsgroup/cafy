"use client";

import { useState, useTransition, type ReactNode } from "react";
import { CaretDown, CaretUp, Plus, Trash } from "@phosphor-icons/react";
import { toast } from "sonner";
import type { BusinessHoursRow, PageSectionRow, SiteSettingsRow } from "@/lib/database.types";
import { saveBusinessHours, savePageSections, saveSettings, type SettingsGroup } from "@/lib/actions/admin/content";
import { CURRENCIES, CURRENCY_CODES } from "@/lib/money";
import { THEMES, THEME_IDS } from "@/lib/theme";
import { DAY_NAMES, sortHours } from "@/lib/hours";
import { SECTION_LABELS } from "@/lib/validation/schemas";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Field, FormSection, Select, SwitchControl, TextArea, TextInput } from "./fields";
import { ImageField } from "./image-field";
import { useUnsavedChanges } from "./use-unsaved-changes";

const TABS = [
  { id: "identity", label: "الهوية" },
  { id: "hero", label: "الواجهة" },
  { id: "about", label: "من نحن" },
  { id: "contact", label: "التواصل" },
  { id: "hours", label: "ساعات العمل" },
  { id: "sections", label: "أقسام الصفحة" },
  { id: "seo", label: "SEO" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function SettingsForms({
  settings,
  hours,
  sections,
  initialTab,
}: {
  settings: SiteSettingsRow;
  hours: BusinessHoursRow[];
  sections: PageSectionRow[];
  initialTab: string;
}) {
  const [tab, setTab] = useState<TabId>(TABS.some((t) => t.id === initialTab) ? (initialTab as TabId) : "identity");
  const [dirty, setDirty] = useState(false);

  function select(next: TabId) {
    if (next === tab) return;
    if (dirty && !window.confirm("لديك تعديلات غير محفوظة في هذا التبويب. الانتقال دون حفظ؟")) return;
    setDirty(false);
    setTab(next);
    window.history.replaceState(null, "", `?tab=${next}`);
  }

  return (
    <div className="grid gap-6">
      <div role="tablist" aria-label="أقسام الإعدادات" className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => select(t.id)}
            className={cn(
              "pressable shrink-0 rounded-full px-4 py-2 text-sm font-medium",
              tab === t.id ? "bg-primary text-primary-ink" : "bg-surface text-ink-2 ring-1 ring-line/70 hover:text-ink",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel">
        {tab === "identity" && <IdentityForm settings={settings} onDirty={setDirty} />}
        {tab === "hero" && <HeroForm settings={settings} onDirty={setDirty} />}
        {tab === "about" && <AboutForm settings={settings} onDirty={setDirty} />}
        {tab === "contact" && <ContactForm settings={settings} onDirty={setDirty} />}
        {tab === "hours" && <HoursForm hours={hours} onDirty={setDirty} />}
        {tab === "sections" && <SectionsForm sections={sections} onDirty={setDirty} />}
        {tab === "seo" && <SeoForm settings={settings} onDirty={setDirty} />}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- plumbing

/** Shared draft/save/dirty handling for one settings group. */
function useGroupForm<T extends Record<string, unknown>>(
  initial: T,
  save: (draft: T) => Promise<{ ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> }>,
  onDirty: (d: boolean) => void,
) {
  const [baseline, setBaseline] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline);
  useUnsavedChanges(dirty && !pending);

  const set = <K extends keyof T>(key: K, value: T[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    onDirty(true);
  };

  function submit() {
    startTransition(async () => {
      const r = await save(draft);
      if (r.ok) {
        setErrors({});
        setBaseline(draft);
        onDirty(false);
        toast.success("تم حفظ الإعدادات");
      } else {
        setErrors(r.fieldErrors ?? {});
        toast.error(r.error);
      }
    });
  }

  return { draft, setDraft, set, errors, pending, dirty, submit, baseline };
}

function SaveBar({ pending, dirty, disabled }: { pending: boolean; dirty: boolean; disabled?: boolean }) {
  return (
    <div className="sticky bottom-0 z-20 -mx-4 border-t border-line bg-bg/92 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:mx-0 lg:rounded-2xl lg:border lg:px-4">
      <div className="flex items-center gap-3">
        <Button type="submit" loading={pending} disabled={!dirty || disabled}>
          حفظ
        </Button>
        <span className="text-sm text-ink-2" aria-live="polite">
          {disabled ? "انتظر انتهاء رفع الصورة…" : dirty ? "لديك تعديلات غير محفوظة" : "كل التغييرات محفوظة"}
        </span>
      </div>
    </div>
  );
}

function FormShell({ onSubmit, children }: { onSubmit: () => void; children: ReactNode }) {
  return (
    <form
      noValidate
      className="grid gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      {children}
    </form>
  );
}

const str = (v: string | null) => v ?? "";
const groupSave = (group: SettingsGroup) => (draft: Record<string, unknown>) => saveSettings(group, draft);

// ---------------------------------------------------------------- identity

function IdentityForm({ settings, onDirty }: { settings: SiteSettingsRow; onDirty: (d: boolean) => void }) {
  const f = useGroupForm(
    {
      cafe_name: settings.cafe_name,
      tagline: str(settings.tagline),
      logo_path: settings.logo_path,
      favicon_path: settings.favicon_path,
      currency: settings.currency,
      theme: settings.theme,
    },
    groupSave("identity"),
    onDirty,
  );
  const [uploading, setUploading] = useState(0);
  const busy = (b: boolean) => setUploading((n) => n + (b ? 1 : -1));
  const currencyChanged = f.draft.currency !== f.baseline.currency;

  return (
    <FormShell onSubmit={f.submit}>
      <FormSection title="الاسم والشعار">
        <Field label="اسم الكافيه" error={f.errors.cafe_name}>
          {(p) => <TextInput {...p} value={f.draft.cafe_name} maxLength={80} onChange={(e) => f.set("cafe_name", e.target.value)} />}
        </Field>
        <Field label="وصف قصير" optional hint="يظهر في الفوتر ومشاركة الروابط." error={f.errors.tagline}>
          {(p) => <TextInput {...p} value={f.draft.tagline} maxLength={160} onChange={(e) => f.set("tagline", e.target.value)} />}
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <ImageField
            label="الشعار"
            value={f.draft.logo_path}
            committedValue={f.baseline.logo_path}
            onChange={(v) => f.set("logo_path", v)}
            onBusyChange={busy}
            folder="branding"
            maxSize={512}
            aspect="logo"
            hint="يفضّل صورة مربعة بخلفية شفافة (PNG أو WebP)."
          />
          <ImageField
            label="أيقونة الموقع"
            value={f.draft.favicon_path}
            committedValue={f.baseline.favicon_path}
            onChange={(v) => f.set("favicon_path", v)}
            onBusyChange={busy}
            folder="branding"
            maxSize={256}
            aspect="logo"
            hint="تظهر في تبويب المتصفح. مربعة، 256 بكسل أو أكثر."
          />
        </div>
      </FormSection>

      <FormSection title="الألوان" description="أنماط مدروسة تضمن وضوح النص في الوضعين الفاتح والداكن.">
        <div role="radiogroup" aria-label="نمط الألوان" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {THEME_IDS.map((id) => {
            const t = THEMES[id];
            const selected = f.draft.theme === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => f.set("theme", id)}
                className={cn("pressable rounded-2xl p-3 text-start ring-1 ring-line", selected && "ring-2 ring-accent")}
              >
                <span className="flex overflow-hidden rounded-xl ring-1 ring-black/5">
                  {[t.light.bg, t.light.surface2, t.light.accent, t.light.primary, t.dark.bg].map((c, i) => (
                    <span key={i} className="h-10 flex-1" style={{ background: c }} />
                  ))}
                </span>
                <span className="mt-2 block font-medium">{t.label}</span>
                <span className="block text-xs text-ink-2">{t.description}</span>
              </button>
            );
          })}
        </div>
      </FormSection>

      <FormSection title="العملة">
        <Field
          label="عملة الأسعار"
          hint="تغيير العملة لا يحوّل الأسعار المخزنة. راجع أسعار المنتجات بعد التغيير."
          error={f.errors.currency}
        >
          {(p) => (
            <Select {...p} value={f.draft.currency} onChange={(e) => f.set("currency", e.target.value)}>
              {CURRENCY_CODES.map((c) => (
                <option key={c} value={c}>
                  {CURRENCIES[c].label} ({c})
                </option>
              ))}
            </Select>
          )}
        </Field>
        {currencyChanged ? (
          <p role="alert" className="rounded-2xl bg-amber-100 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            ستبقى الأرقام كما هي بالعملة الجديدة (مثلاً 140 ليرة ستصبح 140 بالعملة الجديدة). تأكد من مراجعة الأسعار.
          </p>
        ) : null}
      </FormSection>
      <SaveBar pending={f.pending} dirty={f.dirty} disabled={uploading > 0} />
    </FormShell>
  );
}

// ---------------------------------------------------------------- hero

function HeroForm({ settings, onDirty }: { settings: SiteSettingsRow; onDirty: (d: boolean) => void }) {
  const f = useGroupForm(
    {
      hero_eyebrow: str(settings.hero_eyebrow),
      hero_title: settings.hero_title,
      hero_subtitle: str(settings.hero_subtitle),
      hero_image_path: settings.hero_image_path,
    },
    groupSave("hero"),
    onDirty,
  );
  const [uploading, setUploading] = useState(false);

  return (
    <FormShell onSubmit={f.submit}>
      <FormSection title="أعلى الصفحة الرئيسية" description="أول ما يراه الزائر. اجعل العنوان قصيراً والوصف في جملة أو جملتين.">
        <Field label="عنوان صغير" optional error={f.errors.hero_eyebrow}>
          {(p) => <TextInput {...p} value={f.draft.hero_eyebrow} maxLength={80} onChange={(e) => f.set("hero_eyebrow", e.target.value)} />}
        </Field>
        <Field label="العنوان الرئيسي" error={f.errors.hero_title}>
          {(p) => <TextInput {...p} value={f.draft.hero_title} maxLength={120} onChange={(e) => f.set("hero_title", e.target.value)} />}
        </Field>
        <Field label="الوصف" optional error={f.errors.hero_subtitle}>
          {(p) => <TextArea {...p} value={f.draft.hero_subtitle} maxLength={300} onChange={(e) => f.set("hero_subtitle", e.target.value)} />}
        </Field>
        <ImageField
          label="صورة الواجهة"
          value={f.draft.hero_image_path}
          committedValue={f.baseline.hero_image_path}
          onChange={(v) => f.set("hero_image_path", v)}
          onBusyChange={setUploading}
          folder="pages"
          maxSize={2400}
          aspect="wide"
          hint="صورة أفقية عالية الجودة. يُضاف فوقها تظليل لضمان وضوح النص."
        />
      </FormSection>
      <SaveBar pending={f.pending} dirty={f.dirty} disabled={uploading} />
    </FormShell>
  );
}

// ---------------------------------------------------------------- about

type HighlightDraft = { title: string; body: string };

function AboutForm({ settings, onDirty }: { settings: SiteSettingsRow; onDirty: (d: boolean) => void }) {
  const initialHighlights: HighlightDraft[] = Array.isArray(settings.about_highlights)
    ? (settings.about_highlights as HighlightDraft[]).map((h) => ({ title: String(h?.title ?? ""), body: String(h?.body ?? "") }))
    : [];
  const f = useGroupForm(
    {
      about_title: str(settings.about_title),
      about_body: str(settings.about_body),
      about_image_path: settings.about_image_path,
      about_highlights: initialHighlights,
    },
    groupSave("about"),
    onDirty,
  );
  const [uploading, setUploading] = useState(false);
  const list = f.draft.about_highlights;
  const setList = (next: HighlightDraft[]) => f.set("about_highlights", next);

  return (
    <FormShell onSubmit={f.submit}>
      <FormSection title="قصة الكافيه">
        <Field label="العنوان" optional error={f.errors.about_title}>
          {(p) => <TextInput {...p} value={f.draft.about_title} maxLength={120} onChange={(e) => f.set("about_title", e.target.value)} />}
        </Field>
        <Field label="النص" optional hint="اترك سطراً فارغاً بين الفقرات." error={f.errors.about_body}>
          {(p) => <TextArea {...p} rows={7} value={f.draft.about_body} maxLength={3000} onChange={(e) => f.set("about_body", e.target.value)} />}
        </Field>
        <ImageField
          label="الصورة"
          value={f.draft.about_image_path}
          committedValue={f.baseline.about_image_path}
          onChange={(v) => f.set("about_image_path", v)}
          onBusyChange={setUploading}
          folder="pages"
          maxSize={1800}
          aspect="portrait"
        />
      </FormSection>

      <FormSection title="نقاط التميز" description="حتى ست نقاط قصيرة وواقعية. تجنب الأرقام أو الجوائز غير الموثقة.">
        {list.map((h, i) => (
          <div key={i} className="grid gap-3 rounded-2xl p-4 ring-1 ring-line/70">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-ink-2">النقطة {i + 1}</span>
              <div className="flex">
                <button type="button" aria-label="تحريك للأعلى" disabled={i === 0} onClick={() => setList(swap(list, i, i - 1))} className="inline-flex size-9 items-center justify-center rounded-full hover:bg-surface-2 disabled:opacity-30">
                  <CaretUp className="size-4" />
                </button>
                <button type="button" aria-label="تحريك للأسفل" disabled={i === list.length - 1} onClick={() => setList(swap(list, i, i + 1))} className="inline-flex size-9 items-center justify-center rounded-full hover:bg-surface-2 disabled:opacity-30">
                  <CaretDown className="size-4" />
                </button>
                <button type="button" aria-label="حذف النقطة" onClick={() => setList(list.filter((_, j) => j !== i))} className="inline-flex size-9 items-center justify-center rounded-full text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40">
                  <Trash className="size-4" />
                </button>
              </div>
            </div>
            <Field label="العنوان" error={f.errors[`about_highlights.${i}.title`]}>
              {(p) => <TextInput {...p} value={h.title} maxLength={60} onChange={(e) => setList(list.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />}
            </Field>
            <Field label="الوصف" optional>
              {(p) => <TextInput {...p} value={h.body} maxLength={200} onChange={(e) => setList(list.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)))} />}
            </Field>
          </div>
        ))}
        {list.length < 6 ? (
          <Button variant="secondary" onClick={() => setList([...list, { title: "", body: "" }])} className="justify-self-start">
            <Plus weight="bold" className="size-4" />
            إضافة نقطة
          </Button>
        ) : null}
      </FormSection>
      <SaveBar pending={f.pending} dirty={f.dirty} disabled={uploading} />
    </FormShell>
  );
}

function swap<T>(list: T[], a: number, b: number) {
  const next = [...list];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

// ---------------------------------------------------------------- contact

const SOCIAL_FIELDS = [
  ["instagram_url", "Instagram"],
  ["facebook_url", "Facebook"],
  ["tiktok_url", "TikTok"],
  ["x_url", "X"],
  ["youtube_url", "YouTube"],
  ["snapchat_url", "Snapchat"],
] as const;

function ContactForm({ settings, onDirty }: { settings: SiteSettingsRow; onDirty: (d: boolean) => void }) {
  const f = useGroupForm(
    {
      phone: str(settings.phone),
      whatsapp: str(settings.whatsapp),
      email: str(settings.email),
      address: str(settings.address),
      maps_url: str(settings.maps_url),
      instagram_url: str(settings.instagram_url),
      facebook_url: str(settings.facebook_url),
      tiktok_url: str(settings.tiktok_url),
      x_url: str(settings.x_url),
      youtube_url: str(settings.youtube_url),
      snapchat_url: str(settings.snapchat_url),
      footer_text: str(settings.footer_text),
    },
    groupSave("contact"),
    onDirty,
  );
  const ltr = { dir: "ltr" as const, className: "text-left" };

  return (
    <FormShell onSubmit={f.submit}>
      <FormSection title="بيانات التواصل" description="أي حقل تتركه فارغاً يختفي من الموقع تلقائياً.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="الهاتف" optional error={f.errors.phone}>
            {(p) => <TextInput {...p} {...ltr} type="tel" value={f.draft.phone} onChange={(e) => f.set("phone", e.target.value)} placeholder="+90 212 000 00 00" />}
          </Field>
          <Field label="واتساب" optional hint="الرقم مع رمز الدولة." error={f.errors.whatsapp}>
            {(p) => <TextInput {...p} {...ltr} type="tel" value={f.draft.whatsapp} onChange={(e) => f.set("whatsapp", e.target.value)} placeholder="+90 500 000 00 00" />}
          </Field>
        </div>
        <Field label="البريد الإلكتروني" optional error={f.errors.email}>
          {(p) => <TextInput {...p} {...ltr} type="email" value={f.draft.email} onChange={(e) => f.set("email", e.target.value)} />}
        </Field>
        <Field label="العنوان" optional error={f.errors.address}>
          {(p) => <TextInput {...p} value={f.draft.address} maxLength={300} onChange={(e) => f.set("address", e.target.value)} />}
        </Field>
        <Field label="رابط الخرائط" optional hint="انسخ رابط المشاركة من Google Maps أو Apple Maps." error={f.errors.maps_url}>
          {(p) => <TextInput {...p} {...ltr} type="url" value={f.draft.maps_url} onChange={(e) => f.set("maps_url", e.target.value)} placeholder="https://maps.app.goo.gl/..." />}
        </Field>
      </FormSection>

      <FormSection title="حسابات التواصل الاجتماعي" description="روابط كاملة تبدأ بـ https://">
        <div className="grid gap-5 sm:grid-cols-2">
          {SOCIAL_FIELDS.map(([key, label]) => (
            <Field key={key} label={label} optional error={f.errors[key]}>
              {(p) => <TextInput {...p} {...ltr} type="url" value={f.draft[key]} onChange={(e) => f.set(key, e.target.value)} />}
            </Field>
          ))}
        </div>
      </FormSection>

      <FormSection title="الفوتر">
        <Field label="نص الفوتر" optional error={f.errors.footer_text}>
          {(p) => <TextArea {...p} rows={2} value={f.draft.footer_text} maxLength={300} onChange={(e) => f.set("footer_text", e.target.value)} />}
        </Field>
      </FormSection>
      <SaveBar pending={f.pending} dirty={f.dirty} />
    </FormShell>
  );
}

// ---------------------------------------------------------------- hours

function HoursForm({ hours, onDirty }: { hours: BusinessHoursRow[]; onDirty: (d: boolean) => void }) {
  const initial = sortHours(hours).map((h) => ({
    day_of_week: h.day_of_week,
    is_closed: h.is_closed,
    opens_at: h.opens_at?.slice(0, 5) ?? "09:00",
    closes_at: h.closes_at?.slice(0, 5) ?? "22:00",
  }));
  const [baseline, setBaseline] = useState(initial);
  const [days, setDays] = useState(initial);
  const [pending, startTransition] = useTransition();
  const dirty = JSON.stringify(days) !== JSON.stringify(baseline);
  useUnsavedChanges(dirty && !pending);

  const update = (i: number, patch: Partial<(typeof days)[number]>) => {
    setDays((d) => d.map((x, j) => (j === i ? { ...x, ...patch } : x)));
    onDirty(true);
  };

  return (
    <FormShell
      onSubmit={() =>
        startTransition(async () => {
          const r = await saveBusinessHours(days);
          if (r.ok) {
            setBaseline(days);
            onDirty(false);
            toast.success("تم حفظ ساعات العمل");
          } else toast.error(r.error);
        })
      }
    >
      <FormSection title="ساعات العمل" description="إذا كان وقت الإغلاق قبل وقت الفتح فهذا يعني الإغلاق بعد منتصف الليل.">
        {hours.length === 0 ? (
          <p className="text-ink-2">لا توجد أيام في قاعدة البيانات. شغّل ملف البيانات الأولية (seed.sql).</p>
        ) : (
          <ul className="divide-y divide-line/70">
            {days.map((d, i) => (
              <li key={d.day_of_week} className="flex flex-wrap items-center gap-3 py-3">
                <span className="w-20 font-medium">{DAY_NAMES[d.day_of_week]}</span>
                <label className="flex items-center gap-2 text-sm text-ink-2">
                  <SwitchControl checked={!d.is_closed} onCheckedChange={(open) => update(i, { is_closed: !open })} ariaLabel={`${DAY_NAMES[d.day_of_week]} مفتوح`} />
                  {d.is_closed ? "مغلق" : "مفتوح"}
                </label>
                {!d.is_closed ? (
                  <span className="flex items-center gap-2 ms-auto">
                    <input
                      type="time"
                      aria-label={`وقت الفتح يوم ${DAY_NAMES[d.day_of_week]}`}
                      value={d.opens_at}
                      onChange={(e) => update(i, { opens_at: e.target.value })}
                      className="rounded-[var(--radius-field)] border border-line bg-bg px-2.5 py-2 tabular-nums"
                    />
                    <span className="text-ink-2">إلى</span>
                    <input
                      type="time"
                      aria-label={`وقت الإغلاق يوم ${DAY_NAMES[d.day_of_week]}`}
                      value={d.closes_at}
                      onChange={(e) => update(i, { closes_at: e.target.value })}
                      className="rounded-[var(--radius-field)] border border-line bg-bg px-2.5 py-2 tabular-nums"
                    />
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </FormSection>
      <SaveBar pending={pending} dirty={dirty} />
    </FormShell>
  );
}

// ---------------------------------------------------------------- sections

function SectionsForm({ sections, onDirty }: { sections: PageSectionRow[]; onDirty: (d: boolean) => void }) {
  const initial = sections.map((s) => ({ key: s.key, title: str(s.title), subtitle: str(s.subtitle), is_visible: s.is_visible }));
  const [baseline, setBaseline] = useState(initial);
  const [list, setList] = useState(initial);
  const [pending, startTransition] = useTransition();
  const dirty = JSON.stringify(list) !== JSON.stringify(baseline);
  useUnsavedChanges(dirty && !pending);

  const change = (next: typeof list) => {
    setList(next);
    onDirty(true);
  };

  return (
    <FormShell
      onSubmit={() =>
        startTransition(async () => {
          const r = await savePageSections(list as Parameters<typeof savePageSections>[0]);
          if (r.ok) {
            setBaseline(list);
            onDirty(false);
            toast.success("تم حفظ أقسام الصفحة");
          } else toast.error(r.error);
        })
      }
    >
      <FormSection title="أقسام الصفحة الرئيسية" description="رتّب الأقسام وأظهرها أو أخفها، وعدّل عناوينها. الواجهة تبقى دائماً في الأعلى.">
        <ul className="grid gap-3">
          {list.map((s, i) => (
            <li key={s.key} className="grid gap-3 rounded-2xl p-4 ring-1 ring-line/70">
              <div className="flex items-center gap-2">
                <span className="flex-1 font-semibold">{SECTION_LABELS[s.key]}</span>
                <SwitchControl checked={s.is_visible} onCheckedChange={(v) => change(list.map((x, j) => (j === i ? { ...x, is_visible: v } : x)))} ariaLabel={`إظهار ${SECTION_LABELS[s.key]}`} />
                <button type="button" aria-label="تحريك للأعلى" disabled={i === 0} onClick={() => change(swap(list, i, i - 1))} className="inline-flex size-9 items-center justify-center rounded-full hover:bg-surface-2 disabled:opacity-30">
                  <CaretUp className="size-4" />
                </button>
                <button type="button" aria-label="تحريك للأسفل" disabled={i === list.length - 1} onClick={() => change(swap(list, i, i + 1))} className="inline-flex size-9 items-center justify-center rounded-full hover:bg-surface-2 disabled:opacity-30">
                  <CaretDown className="size-4" />
                </button>
              </div>
              {s.is_visible ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="العنوان" optional hint={`الافتراضي: ${SECTION_LABELS[s.key]}`}>
                    {(p) => <TextInput {...p} value={s.title} maxLength={120} onChange={(e) => change(list.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />}
                  </Field>
                  <Field label="وصف قصير" optional>
                    {(p) => <TextInput {...p} value={s.subtitle} maxLength={300} onChange={(e) => change(list.map((x, j) => (j === i ? { ...x, subtitle: e.target.value } : x)))} />}
                  </Field>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </FormSection>
      <SaveBar pending={pending} dirty={dirty} />
    </FormShell>
  );
}

// ---------------------------------------------------------------- seo

function SeoForm({ settings, onDirty }: { settings: SiteSettingsRow; onDirty: (d: boolean) => void }) {
  const f = useGroupForm(
    { seo_title: str(settings.seo_title), seo_description: str(settings.seo_description), og_image_path: settings.og_image_path },
    groupSave("seo"),
    onDirty,
  );
  const [uploading, setUploading] = useState(false);

  return (
    <FormShell onSubmit={f.submit}>
      <FormSection title="محركات البحث والمشاركة">
        <Field label="عنوان الصفحة" optional hint={`${f.draft.seo_title.length}/70 حرفاً. إن تُرك فارغاً يُستخدم اسم الكافيه.`} error={f.errors.seo_title}>
          {(p) => <TextInput {...p} value={f.draft.seo_title} maxLength={70} onChange={(e) => f.set("seo_title", e.target.value)} />}
        </Field>
        <Field label="الوصف" optional hint={`${f.draft.seo_description.length}/200 حرف.`} error={f.errors.seo_description}>
          {(p) => <TextArea {...p} rows={3} value={f.draft.seo_description} maxLength={200} onChange={(e) => f.set("seo_description", e.target.value)} />}
        </Field>
        <ImageField
          label="صورة المشاركة"
          value={f.draft.og_image_path}
          committedValue={f.baseline.og_image_path}
          onChange={(v) => f.set("og_image_path", v)}
          onBusyChange={setUploading}
          folder="pages"
          maxSize={1200}
          aspect="wide"
          hint="تظهر عند مشاركة رابط الموقع. المقاس المثالي 1200×630. إن تُركت فارغة تُستخدم صورة الواجهة."
        />
      </FormSection>
      <SaveBar pending={f.pending} dirty={f.dirty} disabled={uploading} />
    </FormShell>
  );
}
