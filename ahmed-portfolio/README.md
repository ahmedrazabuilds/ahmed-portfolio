# Ahmed Raza Shaikh — Portfolio

Full-Stack Developer | Agentic AI Developer | Blockchain Developer

Ye meri personal portfolio website hai: **Ocean Light** theme, animated sections,
selected projects, More Builds, skills, experience, education, certificates (asal PDFs ke
saath), visitor remarks (meri approval ke baad public hotay hain), contact form aur ek
secured admin panel jahan se saara content manage hota hai.

**Stack:** React + Vite (frontend, **Vercel** par deploy hota hai), Express API
(Vercel serverless function), aur saara data **Supabase** mein (database table +
private storage bucket). Dono free tier par chalte hain, koi paid service nahi.
Localhost par bina Supabase ke bhi chal jata hai (dev ke liye local file).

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

> Production mode mein Supabase lazmi hai: `.env.example` ko copy karke `.env`
> banao aur us mein `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` aur
> `SESSION_SECRET` bharo (neeche Supabase wala hissa dekho). Bina in ke server
> jaan boojh kar start nahi hota — taake live site par data kabhi local file
> mein na jaye aur pehla visitor owner setup na kar le.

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

## Supabase setup (database + uploads) — ek dafa

1. **supabase.com** par free account banao aur **New project** banao
   (koi bhi naam, maslan `ahmed-portfolio`; database password kahin safe likh lo).
2. Project khul jaye to left side se **SQL Editor** kholo, **New query** dabao,
   is project ki file **`supabase/schema.sql`** ka poora text copy karke paste
   karo aur **Run** dabao. Is se `portfolio_store` table aur private
   `portfolio-uploads` storage bucket ban jayenge.
3. **Project Settings → API** mein jao. Wahan se do cheezein chahiye hongi:
   - **Project URL** — ye `SUPABASE_URL` hai.
   - **service_role key** — ye `SUPABASE_SERVICE_ROLE_KEY` hai.
     ⚠️ Ye sab se secret key hai: sirf Vercel ke Environment Variables aur apni
     local `.env` mein dalni hai. **Kabhi GitHub, chat ya screenshot mein nahi.**
4. Ek lambi random string `SESSION_SECRET` ke liye khud bana lo
   (40+ characters, koi bhi random letters/numbers).

Data pehli dafa khud seed ho jata hai (`server/seed.json` se) — table mein
row khud ban jati hai, kuch aur karne ki zaroorat nahi.

## Vercel par deploy (frontend + API)

1. Pehle code GitHub par push karo (neeche wala hissa).
2. **vercel.com** par GitHub se login karke **Add New → Project** dabao aur
   `ahmed-portfolio` repo **Import** karo.
3. ⚠️ **Root Directory** mein **`ahmed-portfolio`** select karo — repo mein
   project ek folder andar hai, ye na kiya to build fail hoga.
   Framework **Vite** khud pehchan lega; Build Command aur Output Directory
   default rehne do (`vercel.json` pehle se set hai).
4. **Environment Variables** mein ye teen add karo (Production ke liye):
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SESSION_SECRET`
5. **Deploy** dabao. Deploy ho jaye to jo URL mile, wohi tumhari live site hai.
6. ⚠️ **Deploy ke foran baad** live site khol kar owner setup mukammal karo
   (Ctrl + Alt + L → password → QR scan → code → recovery codes save).
   Jab tak setup nahi hota, jo pehle setup karega admin usi ka hoga — is liye
   link kisi ko bhejne se pehle ye step lazmi kar lo.

Note: Vercel par upload ki file takreeban **3 MB se choti** rakho (platform ki
request limit hai). CV aur certificate PDFs aam tor par is se choti hoti hain.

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

- **Live site (Vercel) par:** saara content, messages, remarks aur login ki
  maloomat Supabase ki **`portfolio_store`** table ki ek row mein rehti hain,
  aur upload ki hui images/PDFs private **`portfolio-uploads`** bucket mein.
  Ye sab permanent hai — deploy dobara karne se data nahi urta.
- **Localhost dev par** (bina Supabase env vars ke): wohi data
  `data/portfolio.json` aur `data/uploads/` mein rehta hai, sirf testing ke liye.
- Pehli dafa data `server/seed.json` se khud seed ho jata hai (seed mein sirf
  public content hai, koi password nahi).
- Backup chahiye to Supabase dashboard se table ka data export kar lo.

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
├── api/
│   └── index.mjs       Vercel serverless entry (API + uploads)
├── server/
│   ├── app.mjs         Express API + owner login security + Supabase data
│   ├── index.mjs       Localhost runner (dev / production start)
│   └── seed.json       Shuru ka public content (koi secret nahi)
├── supabase/
│   └── schema.sql      Supabase SQL Editor mein paste karne wali file
├── vercel.json         Vercel build + rewrites ki settings
├── data/               Sirf local dev ka data (GitHub par nahi jata)
├── .env.example        Env vars ki misaal (khaali values)
└── package.json        Scripts: dev / build / start
```

Contact: buildwithahmedraza@gmail.com · GitHub: https://github.com/ahmedrazabuilds
