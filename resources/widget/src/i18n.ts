export type WidgetLocale = 'en' | 'az' | 'ru' | 'tr';

type Strings = {
    claim_label: string;
    email_placeholder: string;
    send: string;
    sent: string;
    copy: string;
    copied: string;
    error_blocked: string;
    error_global: string;
    error_per_user: string;
    error_plan_quota: string;
    error_rate_limited: string;
    error_rate_limited_seconds: string;
    error_generic: string;
};

const EN: Strings = {
    claim_label: "Email me the code so I don't lose it",
    email_placeholder: 'you@example.com',
    send: 'Send',
    sent: 'Sent ✓',
    copy: 'Copy',
    copied: 'Copied',
    error_blocked: 'Access denied.',
    error_global: 'This campaign is closed for the day.',
    error_per_user: "You've already played this. Come back later!",
    error_plan_quota: 'This campaign is paused for the month.',
    error_rate_limited: 'Too many tries. Please wait a moment.',
    error_rate_limited_seconds: 'Please try again in {s}s.',
    error_generic: 'Something went wrong. Please try again.',
};

const AZ: Strings = {
    claim_label: 'Kodu mənə email ilə göndər ki, itirməyim',
    email_placeholder: 'siz@example.com',
    send: 'Göndər',
    sent: 'Göndərildi ✓',
    copy: 'Kopyala',
    copied: 'Kopyalandı',
    error_blocked: 'Giriş qadağandır.',
    error_global: 'Bu kampaniya bu gün üçün bağlıdır.',
    error_per_user: 'Bunu artıq oynamısınız. Sonra qayıdın!',
    error_plan_quota: 'Bu kampaniya bu ay üçün dayandırılıb.',
    error_rate_limited: 'Çox cəhd. Bir az gözləyin.',
    error_rate_limited_seconds: '{s} saniyə sonra yenidən cəhd edin.',
    error_generic: 'Xəta baş verdi. Yenidən cəhd edin.',
};

const RU: Strings = {
    claim_label: 'Отправьте мне код на email, чтобы не потерять',
    email_placeholder: 'вы@example.com',
    send: 'Отправить',
    sent: 'Отправлено ✓',
    copy: 'Копировать',
    copied: 'Скопировано',
    error_blocked: 'Доступ запрещён.',
    error_global: 'Кампания закрыта на сегодня.',
    error_per_user: 'Вы уже играли. Возвращайтесь позже!',
    error_plan_quota: 'Кампания приостановлена в этом месяце.',
    error_rate_limited: 'Слишком много попыток. Подождите.',
    error_rate_limited_seconds: 'Попробуйте снова через {s} сек.',
    error_generic: 'Что-то пошло не так. Попробуйте ещё раз.',
};

const TR: Strings = {
    claim_label: 'Kodu kaybetmemek için bana e-posta ile gönder',
    email_placeholder: 'siz@example.com',
    send: 'Gönder',
    sent: 'Gönderildi ✓',
    copy: 'Kopyala',
    copied: 'Kopyalandı',
    error_blocked: 'Erişim reddedildi.',
    error_global: 'Bu kampanya bugünlük kapalıdır.',
    error_per_user: 'Bunu zaten oynadınız. Daha sonra tekrar gelin!',
    error_plan_quota: 'Bu kampanya bu ay için durduruldu.',
    error_rate_limited: 'Çok fazla deneme. Lütfen bekleyin.',
    error_rate_limited_seconds: 'Lütfen {s} saniye sonra tekrar deneyin.',
    error_generic: 'Bir şeyler ters gitti. Tekrar deneyin.',
};

const DICTS: Record<WidgetLocale, Strings> = { en: EN, az: AZ, ru: RU, tr: TR };

export function detectLocale(override?: string | null): WidgetLocale {
    const candidate = (override || (typeof document !== 'undefined' && document.documentElement.lang) ||
        (typeof navigator !== 'undefined' && navigator.language) || 'en')
        .toLowerCase().split('-')[0];
    return (candidate in DICTS ? candidate : 'en') as WidgetLocale;
}

export function makeT(locale: WidgetLocale) {
    const dict = DICTS[locale] ?? EN;
    return (key: keyof Strings, params?: Record<string, string | number>) => {
        const v = dict[key] ?? EN[key];
        if (!params) return v;
        return v.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? `{${k}}`));
    };
}
