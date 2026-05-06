import { useEffect, useState } from "react";
import "./SplashScreen.css";
import LoadingSpinnyThing from "../../components/LoadingSpinnyThing/LoadingSpinnyThing";
import { useTheme } from "../../contexts/ThemeContext";
import { useTranslation } from "../../contexts/TranslationContext";
import { useAutoRefresh } from "../../hooks/useAutoRefresh";

import arFacts from "../../locales/ar/FunFacts.json";
import cnFacts from "../../locales/cn/FunFacts.json";
import deFacts from "../../locales/de/FunFacts.json";
import enFacts from "../../locales/en/FunFacts.json";
import esFacts from "../../locales/es/FunFacts.json";
import frFacts from "../../locales/fr/FunFacts.json";
import heFacts from "../../locales/he/FunFacts.json";
import iaFacts from "../../locales/ia/FunFacts.json";
import itFacts from "../../locales/it/FunFacts.json";
import jpFacts from "../../locales/jp/FunFacts.json";
import krFacts from "../../locales/kr/FunFacts.json";
import tlFacts from "../../locales/tl/FunFacts.json";
import ptFacts from "../../locales/pt/FunFacts.json";
import ruFacts from "../../locales/ru/FunFacts.json";
import ukFacts from "../../locales/uk/FunFacts.json";

const factsMap = {
    ar: arFacts,
    cn: cnFacts,
    de: deFacts,
    en: enFacts,
    es: esFacts,
    fr: frFacts,
    he: heFacts,
    ia: iaFacts,
    it: itFacts,
    jp: jpFacts,
    kr: krFacts,
    tl: tlFacts,
    pt: ptFacts,
    ru: ruFacts,
    uk: ukFacts
}

// fun facts sourced from https://www.sciencefocus.com/science/fun-facts

export default function SplashScreen() {
    const { t, language, isRTL } = useTranslation(); // Remove unused functions
    const [fact, setFact] = useState("");
    const [factIndex, setFactIndex] = useState(null);

    // Get facts array for current language
    const facts = factsMap[language] || factsMap.en;

    // Function to get random fact
    const getRandomFact = () => {
        if (!facts || facts.length === 0) return; // Add safety check

        const randomIndex = Math.floor(Math.random() * facts.length);
        setFact(facts[randomIndex]); // Fixed: setFact, not setCurrentFact
        setFactIndex(randomIndex);
    };

    // Initialize with a random fact
    useEffect(() => {
        getRandomFact();
    }, [language]); // Re-run when language changes

    return (
        <div className={`splash ${isRTL ? 'rtl' : ''}`}>
            <div className="splashLogoCont">
                {/* Animated spinning SVG */}
                <LoadingSpinnyThing size={96} />
            </div>

            <div className="splash-fact-cont">
                <p className="fact">
                    <b>{t("splash.dyk")}</b>
                    <br />
                    {fact}
                    <br />
                    <a
                        href="https://www.sciencefocus.com/science/fun-facts"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="splash-source-link"
                    >
                        {t("splash.source")}
                    </a>
                    <br />
                    <br />
                    <br />
                    {t("splash.load_info")}
                </p>
            </div>
        </div>
    );
}