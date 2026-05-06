import { supabase } from "../../supabaseClient";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import Button from "../../components/Button/Button";
import "./Login.css"
import SpeakUpLogo from "../../components/Icons/SpeakUpLogo/SpeakUpLogo";

export default function Login() {
    const navigate = useNavigate();

    // Redirect to home if already logged in.
    // AuthContext handles post-OAuth redirect, so this only matters for
    // users who navigate to /login while already having a valid session.
    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (session) navigate("/", { replace: true });
        });
        // Do NOT add an onAuthStateChange listener here — AuthContext already
        // handles all auth events globally and will navigate away from /login
        // after a successful SIGNED_IN event.
    }, []);

    const handleLogin = async () => {
        // 1. Get the URL for the OAuth flow without redirecting the main window
        const { data, error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: `${window.location.origin}/auth/callback`,
                skipBrowserRedirect: true, // This is the key change
                queryParams: {
                    hd: "dlsl.edu.ph",
                    access_type: 'offline',
                    prompt: 'select_account',
                },
            },
        });

        if (error) {
            console.error("Error:", error.message);
            return;
        }

        // 2. Open the returned URL in a popup window
        if (data?.url) {
            window.open(data.url, '_blank', 'width=500,height=600');
        }
    };


    const cwg = [
        { prompt: "تابع مع جوجل", direction: "rl" },
        { prompt: "继续使用 Google", direction: "lr" },
        { prompt: "Mit Google fortfahren", direction: "lr" },
        { prompt: "Continue with Google", direction: "lr" },
        { prompt: "Continuar con Google", direction: "lr" },
        { prompt: "Continuer avec Google", direction: "lr" },
        { prompt: "המשך עם גוגל", direction: "rl" },
        { prompt: "Ontinuecay ithway Ooglegay", direction: "lr" },
        { prompt: "Continua con Google", direction: "lr" },
        { prompt: "Googleで続行", direction: "lr" },
        { prompt: "Google에서 계속 진행", direction: "lr" },
        { prompt: "Continuar com o Google", direction: "lr" },
        { prompt: "Продолжить с Google", direction: "lr" },
        { prompt: "Magpatuloy sa Google", direction: "lr" },
        { prompt: "Продовжити з Google", direction: "lr" }
    ];

    const [cwgText] = useState(cwg[3]);

    return (
        <>
            <div className="page-cont login">
                <div className="login-form-cont">
                    <SpeakUpLogo size={128} />
                    <h1 style={{ fontSize: "48px" }}>SpeakUp</h1>
                    <Button
                        variant="primary"
                        text={cwgText.prompt}
                        icon={
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" className="bi bi-google" viewBox="0 0 16 16">
                                <path d="M15.545 6.558a9.4 9.4 0 0 1 .139 1.626c0 2.434-.87 4.492-2.384 5.885h.002C11.978 15.292 10.158 16 8 16A8 8 0 1 1 8 0a7.7 7.7 0 0 1 5.352 2.082l-2.284 2.284A4.35 4.35 0 0 0 8 3.166c-2.087 0-3.86 1.408-4.492 3.304a4.8 4.8 0 0 0 0 3.063h.003c.635 1.893 2.405 3.301 4.492 3.301 1.078 0 2.004-.276 2.722-.764h-.003a3.7 3.7 0 0 0 1.599-2.431H8v-3.08z" />
                            </svg>
                        }
                        onClick={handleLogin}
                        extraClass={`loginButton ${cwgText.direction}`}
                        data-use_fedcm_for_prompt="true"
                    />
                </div>
            </div>
        </>
    );
}
