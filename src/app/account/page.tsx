"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import goal from "../onboarding/goal.module.css";
import styles from "./account.module.css";
import { Route, ArrowLeft, ArrowRight, Eye, EyeOff, BookOpen, LockKeyhole, Mail } from "lucide-react";
import { studentAuth, authEnabled } from "@/lib/auth-client";
import { apiFetch, clearCache } from "@/lib/api-client";

const preview = process.env.NODE_ENV === "development" && !authEnabled;

type Mode = "login" | "register" | "forgot" | "reset";
const titles = { login: "Welcome back", register: "Save your progress", forgot: "Forgot your password?", reset: "Choose a new password" };

function clearStudyData() {
  clearCache();
  for (const key of Object.keys(sessionStorage)) {
    if (key.startsWith("reroute.")) sessionStorage.removeItem(key);
  }
}

export default function Account() {
  const [mode, setMode] = useState<Mode>("login");
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(authEnabled);
  const [notice, setNotice] = useState("");
  const [signedIn, setSignedIn] = useState("");
  useEffect(() => {
    if (new URLSearchParams(location.search).get("mode") === "register") setMode("register");
    const auth = studentAuth();
    if (!auth) return;
    const reset = new URLSearchParams(location.search).has("reset");
    const { data } = auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || event === "SIGNED_IN") clearStudyData();
      if (event === "PASSWORD_RECOVERY" || (reset && session && event === "INITIAL_SESSION")) setMode("reset");
      setSignedIn(session?.user.email || "");
      setBusy(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function run(task: () => Promise<void>) {
    setBusy(true);
    setNotice("");
    try { await task(); }
    catch (error) {
      setNotice(error instanceof Error ? error.message : "Please try again.");
    } finally { setBusy(false); }
  }

  async function resume() {
    const { resume } = await apiFetch<{resume: null | {
      studentId: string; diagnosticId: string; targetScore: number; completed: boolean;
    }}>("/api/account");
    clearStudyData();
    if (resume) sessionStorage.setItem("reroute.diagnostic", JSON.stringify(resume));
    location.replace(!resume ? "/onboarding" : resume.completed ? "/fingerprint" : "/diagnostic");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!authEnabled) return;
    const password = String(new FormData(event.currentTarget).get("password") || "");
    void run(async () => {
      const auth = studentAuth()!;
      const redirectTo = location.origin + "/account";
      if (mode === "forgot") {
        const { error } = await auth.resetPasswordForEmail(email, { redirectTo: redirectTo + "?reset=1" });
        if (error) throw error;
        setNotice("Check your email for a reset link. Open it in this browser.");
      } else if (mode === "reset") {
        const { error } = await auth.updateUser({ password });
        if (error) throw error;
        history.replaceState(null, "", "/account");
        setMode("login");
        setNotice("Password updated.");
      } else {
        const { data, error } = mode === "register"
          ? await auth.signUp({ email, password, options: { emailRedirectTo: redirectTo } })
          : await auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (data.session) await resume();
        else setNotice("Open the confirmation email in this browser, then sign in.");
      }
    });
  }

  const profile = signedIn && mode !== "reset";
  const recovery = mode === "forgot" || mode === "reset";
  const switchMode = (next: Mode) => {
    setMode(next);
    setNotice("");
    setVisible(false);
    history.replaceState(null, "", next === "register" ? "/account?mode=register" : "/account");
  };

  return <main className={goal.page}>
    <header>
      <Link href="/"><Route size={30} aria-hidden />ReRoute</Link>
      <Link href="/"><ArrowLeft size={18} aria-hidden />Back home</Link>
    </header>
    <div className={styles.layout}>
      <section className={styles.intro}>
        <Image src="/study.svg" width={560} height={460} priority alt="" />
        <div>
          <h1>{recovery ? "Let’s get you" : "Your own"}<br/><span>{recovery ? "back in." : "study space."}</span></h1>
          <p>{recovery ? "Your saved answers and study progress stay right where you left them." : "Pick up where you left off and practise the topics you find tricky."}</p>
        </div>
      </section>
      <section className={goal.card} aria-labelledby="account-title">
        <div className={styles.subject}><BookOpen size={17} aria-hidden />ReRoute</div>
        <h2 id="account-title">{profile ? "Welcome back" : titles[mode]}</h2>
        {!authEnabled && !preview ? <p>Sign-in is being set up. You can still practise as a guest.</p> :
          profile ? <>
            <p className="break-words">{signedIn}</p>
            <button className={goal.start} disabled={busy} onClick={() => void run(resume)}>Continue studying <ArrowRight size={18}/></button>
            <button className={styles.link} disabled={busy} onClick={() => void run(async () => {
              const { error } = await studentAuth()!.signOut({ scope: "local" });
              if (error) throw error;
              clearStudyData();
              location.replace("/");
            })}>Sign out</button>
          </> : <form method="post" key={mode} onSubmit={submit} className={styles.form}>
            {mode === "forgot" && <p>Enter your account email to get a password reset link.</p>}
            {mode !== "reset" && <div>
              <label htmlFor="email">Email address</label>
              <div className={styles.field}><Mail size={19} aria-hidden />
                <input id="email" required type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} />
              </div>
            </div>}
            {mode !== "forgot" && <div>
              <div className={styles.row}>
                <label htmlFor="password">{mode === "reset" ? "New password" : "Password"}</label>
                {mode === "login" && <button className={styles.link} type="button" onClick={() => switchMode("forgot")}>Forgot password?</button>}
              </div>
              <div className={styles.field}><LockKeyhole size={19} aria-hidden />
                <input id="password" required type={visible ? "text" : "password"} name="password" minLength={mode === "login" ? 1 : 12} placeholder={mode === "login" ? "Enter your password" : "At least 12 characters"} autoComplete={mode === "login" ? "current-password" : "new-password"} />
                <button type="button" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={19}/> : <Eye size={19}/>}</button>
              </div>
            </div>}
            <button disabled={busy || preview} className={goal.start}>{({ login:"Sign in", register:"Create account", forgot:"Send reset link", reset:"Update password" })[mode]}<ArrowRight size={19} aria-hidden /></button>
            {!recovery && <>
              <div className={styles.divider}>or</div>
              <button className={styles.google} type="button" disabled={busy || preview} onClick={() => void run(async () => {
                const { error } = await studentAuth()!.signInWithOAuth({ provider:"google", options:{ redirectTo: location.origin + "/account" } });
                if (error) throw error;
              })}><span aria-hidden>G</span>Continue with Google</button>
            </>}
            <div className={styles.switch}>
              {mode === "login" ? "New to ReRoute? " : mode === "register" ? "Already have an account? " : ""}
              <button type="button" className={styles.link} onClick={() => switchMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "Create account" : "Back to sign in"}</button>
            </div>
          </form>}
        <div role="status">{notice && <p>{notice}</p>}</div>
        {preview && <div role="note" className={styles.note}>Local preview · Account submissions are disabled.</div>}
      </section>
      {!signedIn && <Link className={styles.guest} href="/onboarding">Practise as a guest without syncing <ArrowRight size={16}/></Link>}
    </div>
  </main>;
}
