<p align="center">
  <img src="./assets/images/zad-banner.png" alt="زاد — Zad Banner" width="100%" />
</p>

<h1 align="center">زاد | Zad</h1>

<p align="center">
  <strong>رفيقك اليومي للمحافظة على الصلاة والمصحف الشريف والأذكار — تطبيق مفتوح المصدر وصدقة جارية</strong>
  <br />
  <sub>Your Daily Companion for Prayers, the Noble Quran, and Adhkar — Open Source &amp; Sadaqah Jariyah</sub>
</p>

<p align="center">
  <a href="#العربية">العربية</a> &nbsp;•&nbsp; <a href="#english">English</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/License-MIT-0E5A47?style=for-the-badge" alt="MIT License" />
  <img src="https://img.shields.io/badge/Expo-SDK%2058-083A2E?style=for-the-badge" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/React%20Native-0.88-145A48?style=for-the-badge" alt="React Native" />
  <img src="https://img.shields.io/badge/Platform-iOS%20%7C%20Android%20%7C%20Web-9B752E?style=for-the-badge" alt="Platforms" />
</p>

<p align="center">
  <a href="https://donate.stripe.com/5kQ8wRgOZgF90lc4DwfAc00" target="_blank" rel="noopener noreferrer">
    <img src="https://img.shields.io/badge/Support%20the%20Developer%20%7C%20%D8%A7%D8%AF%D8%B9%D9%85%20%D8%A7%D9%84%D9%85%D8%B7%D9%88%D8%B1-B8923E?style=for-the-badge&logo=stripe&logoColor=white" alt="Support the Developer | ادعم المطور" />
  </a>
</p>

---

<a id="العربية"></a>

<div dir="rtl">

## صدقة جارية

> **اللَّهُمَّ اجْعَلْ هَذَا الْعَمَلَ صَدَقَةً جَارِيَةً خَالِصَةً لِوَجْهِكَ الْكَرِيمِ، عَنْ رُوحِ الْمُطَوِّرِ وَوَالِدَيْهِ، وَاغْفِرْ لَهُمْ، وَارْحَمْهُمْ، وَبَارِكْ فِي كُلِّ مَنْ نَشَرَهُ أَوْ سَاهَمَ فِي تَطْوِيرِهِ أَوِ انْتَفَعَ بِهِ.**

هذا المشروع **مجاني بالكامل، خالٍ من الإعلانات، ومفتوح المصدر (Open Source)** بموجب رخصة MIT، أُعدّ ليكون **صدقة جارية عن روح المطور ووالديه**. طُوِّر التطبيق بواسطة **[olovix.com](https://olovix.com)**، ويُرحَّب بكل مطور ومصمم يود المساهمة في تطويره أو نشره ابتغاء الأجر والنفع العام.

### دعم المطور (اختياري)

التطبيق مجاني دائماً وبدون إعلانات. إذا أحببت دعم المطور للمساهمة في استمرار التطوير وتغطية التكاليف:

<p align="right">
  <a href="https://donate.stripe.com/5kQ8wRgOZgF90lc4DwfAc00" target="_blank" rel="noopener noreferrer">
    <img src="https://img.shields.io/badge/%D8%A7%D8%AF%D8%B9%D9%85%20%D8%A7%D9%84%D9%85%D8%B7%D9%88%D8%B1-0B4639?style=for-the-badge&logo=stripe&logoColor=DEC074" alt="ادعم المطور" />
  </a>
</p>

## المميزات الرئيسية

- **المصادقة ببطاقة QR والمزامنة دون إنترنت (Offline-First):** فتح حساب جديد أو تسجيل الدخول بمسح بطاقة QR محلياً على الجهاز دون رفع أي صور، مع 20 أفاتار ثلاثي الأبعاد مدمجة محلياً، وحفظ آمن لبيانات الدخول عبر `expo-secure-store`، وطابور مزامنة تلقائي (`Outbox`) عند عودة الإنترنت ([توثيق المزامنة](./docs/offline-sync.md)).
- **خريطة الصلوات اليومية (مسار تصاعدي لأعلى):** مسار يومي يبدأ من الفجر صعوداً عبر الفروض الخمسة مع عرض التواريخ الحقيقية ومواقيت الصلاة الفلكية، مع منع تسجيل أي يوم لم يأتِ أو فرض لم يحن وقته بعد.
- **المصحف الشريف بتصميم المصحف المدني (15 سطراً):** عرض بملء الشاشة لصفحات مصحف المدينة النبوية عالية الدقة (مجمع الملك فهد) على ورق كريمي دافئ ووضع ليلي مريح، مع تمرير أفقي يميناً ويساراً عبر الـ 604 صفحة وتخزين محلي للقراءة دون إنترنت، و**احتساب النقاط تلقائياً** (+15 نقطة لكل صفحة و+40 نقطة عند إتمام الورد اليومي) وفهرس سريع للسور والأجزاء وأرقام الصفحات.
- **كروت الأذكار والأدعية (حصن المسلم):** جلب كامل أذكار حصن المسلم وتخزينها محلياً للعمل دون اتصال، مع عرضها في كروت تفاعلية قابلة للتمرير وحلقة تسبيح دائرية ونقاط ومكافآت.
- **هوية رسمية بالوضعين الفاتح والداكن:** خط `Baloo Bhaijaan 2` العربي، وأيقونات من `MaterialCommunityIcons`، وشريط تنقل أصلي للآيفون (`NativeTabs` بـ SF Symbols)، وإشعارات نقاط بنمط الجزيرة العائمة، وتحكم مستقل في الأصوات والاهتزاز.

## التشغيل محلياً

```bash
git clone https://github.com/abdelw7abanwr/zad.git
cd zad
npm install
npx expo start
```

## المساهمة

نرحب بمساهماتكم عبر GitHub Pull Requests:
1. اعمل Fork للمستودع.
2. أنشئ فرعاً جديداً: `git checkout -b feature/improvement`.
3. تأكد من نجاح `npx tsc --noEmit` و`npx expo lint`.
4. أرسل Pull Request بوصف واضح للتعديل.

</div>

---

<a id="english"></a>

## Sadaqah Jariyah (Ongoing Charity)

> *O Allah, make this project a pure ongoing charity (**Sadaqah Jariyah**) dedicated for the sake of Your noble countenance, on behalf of the developer and their parents. Forgive them, have mercy upon them, and bless everyone who uses, shares, or contributes to it.*

**Zad (زاد)** is completely **free, ad-free, and Open Source** under the **MIT License**, dedicated as a **Sadaqah Jariyah** for the developer and their parents, developed by **[olovix.com](https://olovix.com)**. Everyone is welcome to use, fork, improve, and share it for the benefit of the community.

### Support the Developer (Optional)

Zad will always remain free and ad-free. If you would like to support the developer and ongoing maintenance:

<p>
  <a href="https://donate.stripe.com/5kQ8wRgOZgF90lc4DwfAc00" target="_blank" rel="noopener noreferrer">
    <img src="https://img.shields.io/badge/Support%20the%20Developer-0B4639?style=for-the-badge&logo=stripe&logoColor=DEC074" alt="Support the Developer" />
  </a>
</p>

## Key Features

- **Offline-First QR Auth, 20 Local 3D Avatars & Auto-Sync:** Account registration with one-time scannable QR recovery card, local on-device QR login (`expo-camera`), 20 bundled 3D avatars (`avatar_id: 1..20`), `expo-secure-store` credential persistence, and FIFO outbox sync on reconnect ([Offline Sync Architecture](./docs/offline-sync.md)).
- **Upward Daily Prayer Map (Real Dates & Time Locks):** An upward journey path climbing from Fajr through Dhuhr, Asr, Maghrib, and Isha for each calendar date. Astronomical prayer time calculations prevent logging future days or prayers whose Adhan time has not yet arrived, while rewarding completed prayers and daily streaks with points and dignified Arabic encouragement.
- **Authentic 15-Line Madani Mushaf & Daily Wird:** Full-screen distraction-free HD King Fahd Complex Madani Mushaf pages rendered on warm parchment (`#FAF6EA` light / `#081411` dark), right-to-left horizontal swiping across all 604 pages, tap-to-reveal reading controls (Surah/Juz/Page index & Daily Wird goal), offline disk caching & prefetching, and **automatic point rewards** (`+15` per page, `+40` Daily Wird bonus).
- **Interactive Hisn Al-Muslim Adhkar Cards:** Fetches the complete Hisn Al-Muslim collection with offline caching, presented as a 2-column category grid and horizontally swipeable Dua cards with a circular Tasbih progress ring and unified points.
- **Banner-Matched Light & Dark Design + Native iOS Navigation:** Styled in Andalusian Emerald & Antique Gold with `Baloo Bhaijaan 2`, `MaterialCommunityIcons`, Dynamic Island-style points notices, independent Sound & Haptics controls, manual Light/Dark/System switching, and **native iOS `NativeTabs`** (`UITabBarController` with SF Symbols).

## Tech Stack

- **Expo SDK 58** · **React Native 0.88** · **TypeScript**
- **Expo Router** (`NativeTabs` on iOS + file-based routing)
- **Zustand** + **AsyncStorage** for offline-first persistence
- **React Native Reanimated** & **React Native SVG** for sculpted 3D icons and smooth transitions
- **Expo Audio** & **Expo Haptics** for soft acoustic & tactile feedback
- **Quran.com API v4** (15-line Uthmani layout) & **AlQuran Cloud API** (fallback) + **Hisn Al-Muslim JSON API**

## Getting Started

1. Clone the repository:
   ```bash
   git clone https://github.com/abdelw7abanwr/zad.git
   cd zad
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npx expo start
   ```

4. Run typecheck and lint:
   ```bash
   npx tsc --noEmit
   npx expo lint
   ```

## Contributing

Contributions from developers and designers are warmly welcomed:

1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/your-feature`.
3. Ensure `npx tsc --noEmit` and `npx expo lint` pass cleanly.
4. Open a Pull Request describing your changes.

## License & Developer

This project is open source, free, and ad-free under the [MIT License](./LICENSE).
Developed by **[olovix.com](https://olovix.com)** as a Sadaqah Jariyah for the developer and their parents.
