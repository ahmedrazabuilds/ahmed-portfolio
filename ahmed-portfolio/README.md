# Ahmed Raza Shaikh — Portfolio

Full-Stack Developer | Agentic AI Developer | Blockchain Developer

Ye meri personal portfolio website hai: **Ocean Light** theme, animated sections,
selected projects, More Builds, skills, experience, education, certificates (asal PDFs ke
saath), visitor remarks (meri approval ke baad public hotay hain), contact form aur ek
secured admin panel jahan se saara content manage hota hai.

**Stack:** React + Vite (frontend), Express (server), data ek local JSON file mein.
Koi paid service, external database ya account nahi chahiye — sab kuch tumhare apne
computer par chalta hai.

---

## Localhost par chalana (Windows)

### Pehle ye install hona chahiye
- **Node.js 18 ya us se naya** — https://nodejs.org se LTS version install karo.
- Check karne ke liye PowerShell mein: `node --version`

### Steps
1. ZIP file ko unzip karo. Andar **`ahmed-portfolio`** folder milega.
2. Us folder ko **VS Code** mein kholo (File → Open Folder).
3. VS Code mein terminal kholo: **Terminal → New Terminal** (PowerShell khulega).
4. Ye commands ek ek karke chalao:

```powershell
npm.cmd install
npm.cmd run dev
```

> **Note:** PowerShell mein `npm` ki jagah **`npm.cmd`** likho, kyunke PowerShell aksar
> `npm.ps1` script ko block kar deta hai. `npm.cmd` hamesha chalta hai.

5. Terminal mein `Local: http://localhost:5173` likha ayega. Browser mein kholo:

   **http://localhost:5173**

6. Server band karne ke liye terminal mein **Ctrl + C** dabao.

Pehli dafa `npm.cmd install` mein kuch minute lag sakte hain — ye normal hai.
Us ke baad har dafa sirf `npm.cmd run dev` chalana hai.

### Production build (final version chalana ho to)
```powershell
npm.cmd run build
npm.cmd start
```
Phir wohi address kholo: **http://localhost:5173**

---

## Pehli dafa owner setup (admin login)

Site par koi login button nahi hai — admin hidden tareeqay se khulta hai:

1. Site kholo, page par click karke **Ctrl + Alt + L** (L for login) dabao.
   Agar ye na chale (Windows mein kabhi koi app ya desktop shortcut ye
   combination pehle hi pakar leta hai, to page tak pohanchta hi nahi),
   to **Ctrl + Alt + Shift + L** dabao — ye fallback shortcut hai.
   **Ctrl + Shift + L** bhi kaam karta hai.
   (Ya upar nav mein mere naam "Ahmed Raza Shaikh" par **3 seconds ke andar
   5 dafa click/tap** karo.) Saaray tareeqay kaam karte hain — bas pehle
   page par ek click kar lo taake keyboard page par focus ho.
2. **Create password** karo — password sirf ek dafa banta hai, koi length limit nahi.
3. **QR code** ayega — authenticator app (Google Authenticator / Authy) se scan karke
   app ka **6-digit code** dalo.
4. **Recovery codes** milenge — inhein kisi safe jagah save kar lo. Ye sirf ek dafa
   dikhte hain.
5. Admin panel khul jayega. Wahan se projects, skills, experience, certificates,
   profile, CV, messages (inbox) aur remarks manage kar sakte ho.

**Us ke baad har login par, isi order mein:**
1. Authenticator app ke saved account ka **6-digit code**
   (QR login par nahi dikhta, scan karne ki zaroorat nahi;
   recovery code bhi chal sakta hai)
2. Sab se aakhir mein **password**
3. Admin khul jayega

Koi email verification nahi hai. 5 dafa ghalat code/password dala to login
15 minute ke liye band ho jata hai. Session 8 ghante baad expire ho jata hai.

> QR code aur recovery codes ka screenshot kisi ke saath share na karo.

---

## GitHub par daalna

1. GitHub par ek **naya khaali (empty) repository** banao — README, .gitignore ya
   license add **na** karo, bilkul khaali rakho.
2. **Git Bash** kholo aur project folder mein jao, phir ye commands chalao
   (`<repo-url>` ki jagah apne repository ka URL likho):

```bash
git init
git add .
git commit -m "Ahmed Raza Shaikh portfolio"
git branch -M main
git remote add origin <repo-url>
git push -u origin main
```

3. Baad mein changes bhejne ke liye:
```bash
git add .
git commit -m "Update portfolio"
git push
```

> **⚠️ Bohat zaroori:** `data/` folder aur `.env` file **kabhi GitHub par commit na
> karo**. In mein tumhara password hash, authenticator secret, recovery codes,
> contact messages aur uploads hote hain. `.gitignore` pehle se inhein rokta hai —
> `git add .` ke baad agar shak ho to `git status` se check kar lo ke `data/` ki
> koi file list mein nahi hai.

---

## Data kahan rehta hai?

- Saara content, messages, remarks aur login ki maloomat **`data/portfolio.json`**
  mein rehti hain. Ye file pehli dafa server chalne par `server/seed.json` se
  khud ban jati hai (seed mein sirf public content hai, koi password nahi).
- Upload ki hui images/PDFs **`data/uploads/`** mein jati hain.
- Apna data backup karna ho to poora `data/` folder copy kar lo.
- **Public deploy note:** localhost par ye setup bilkul theek hai. Agar baad mein
  site ko internet par live karna ho (Vercel/Render waghera) to wahan ek asal
  database aur file storage lagana parega, kyunke wahan local `data/` folder
  permanent nahi rehta.

## Port badalna ho to

`.env.example` ko copy karke `.env` banao aur us mein `PORT=3000` jaisi value likho,
phir server dobara chalao. `.env` ko GitHub par kabhi commit na karo.

---

## Project structure

```
ahmed-portfolio/
├── index.html          Page ka shell
├── src/                React frontend (App, Admin, OwnerAccess, theme)
│   └── assets/         Certificate PDFs aur previews
├── server/
│   ├── index.mjs       Express server + API + owner login security
│   └── seed.json       Shuru ka public content (koi secret nahi)
├── data/               Runtime data (GitHub par nahi jata)
├── .env.example        Optional settings ki misaal (khaali values)
└── package.json        Scripts: dev / build / start
```

Contact: buildwithahmedraza@gmail.com · GitHub: https://github.com/ahmedrazabuilds
