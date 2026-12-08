# AZi — راهنمای انتشار سه محصول با دامنه رایگان

هر محصول به‌صورت یک پروژه مستقل Cloudflare Pages منتشر می‌شود. هر پروژه می‌تواند یک نشانی جداگانه با پسوند `.pages.dev` داشته باشد. نام نهایی و آزادبودن نام پروژه هنگام ساخت در داشبورد Cloudflare بررسی می‌شود.

## تنظیمات مشترک
- Git provider: GitHub
- Repository: `azizullahezati27-bot/Azi`
- Production branch: `main`
- Framework preset: `None`
- Build command: خالی
- Build output directory: `.`

## پروژه اول — AZi Wish
- Project name پیشنهادی: `aziwish`
- Root directory: `aziwish`

## پروژه دوم — AZi Messenger
- Project name پیشنهادی: `azimessenger`
- Root directory: `messenger`

## پروژه سوم — AZi VPN
- Project name پیشنهادی: `azivpn`
- Root directory: `vpn`

## مراحل ساخت هر پروژه
1. وارد https://dash.cloudflare.com/ شوید و حساب Cloudflare بسازید یا وارد شوید.
2. از بخش Workers & Pages گزینه Create application و سپس Pages را انتخاب کنید.
3. گزینه Import an existing Git repository را بزنید و GitHub را وصل/اجازه‌دهی کنید.
4. مخزن `azizullahezati27-bot/Azi` را انتخاب کنید.
5. تنظیمات همان پروژه را طبق جدول بالا وارد کنید.
6. Save and Deploy را بزنید.
7. پس از موفقیت Deploy، Cloudflare نشانی واقعی `.pages.dev` را نمایش می‌دهد.

## نکات مهم
- برای هر محصول یک Cloudflare Pages project جدا بسازید؛ هر سه می‌توانند از همان GitHub repository استفاده کنند.
- این فرایند به ورود و اجازه‌دهی صاحب حساب Cloudflare/GitHub نیاز دارد؛ از طرف دستیار نمی‌توان مجوز حساب را به‌جای مالک اعطا کرد.
- تا زمانی که Cloudflare هر پروژه را Deploy نکند، نشانی `.pages.dev` فعال و تأییدشده نیست.
- انتشار صفحه معرفی AZi VPN به معنی فعال‌بودن سرور VPN یا آماده‌بودن سرویس تونل نیست.
