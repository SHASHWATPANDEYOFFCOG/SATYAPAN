import type { Dictionary } from './en';

/**
 * Hindi is a first-class interface language, not a late addition. The officer
 * workbench ships bilingual; the bidder pre-flight portal additionally carries
 * regional languages, because a supplier in Tamil Nadu fixing their own
 * compliance gap should not have to do it in a second language.
 */
export const hi: Dictionary = {
  app: {
    name: 'सत्यापन',
    tagline: 'प्रमाणित खरीद आसूचना',
    skipToContent: 'मुख्य सामग्री पर जाएँ',
  },
  nav: {
    overview: 'अवलोकन',
    tenders: 'निविदाएँ',
    alerts: 'चेतावनियाँ',
    audit: 'अंकेक्षण अभिलेख',
    sources: 'स्रोत',
    search: 'खोजें',
    commandHint: 'खोजें',
    theme: 'थीम बदलें',
    language: 'भाषा',
    officer: 'क्रय अधिकारी',
  },
  queue: {
    title: 'आपके ध्यान की आवश्यकता',
    subtitle: 'अंक के अनुसार नहीं, निर्णय-प्रभाव के अनुसार क्रमित',
    furtherBidders: '{{count}} अन्य बोलीदाता · कोई अपवाद नहीं · कवरेज 95% से अधिक · अनुशंसा: आगे बढ़ें',
    open: 'खोलें',
    empty: 'इस फ़िल्टर से कोई बोलीदाता मेल नहीं खाता।',
    clearFilter: 'फ़िल्टर हटाएँ',
  },
  score: {
    compliance: 'अनुपालन',
    coverage: 'कवरेज',
    risk: 'सत्यनिष्ठा जोखिम',
    band: 'विश्वास परिसर',
    coverageHelp:
      'कवरेज उन अपेक्षाओं का भारित अंश है जिन्हें वास्तव में निर्धारित किया जा सका। यह अंक के साथ दिखाया जाता है, उसमें कभी मिलाया नहीं जाता।',
  },
  decision: {
    title: 'निर्णय पटल',
    recommends: 'सत्यापन की अनुशंसा',
    yours: 'निर्णय आपका है। इसे दर्ज करने पर आपकी पहचान, कारण कोड और यह साक्ष्य समुच्चय अंकेक्षण अभिलेख में लिखा जाता है।',
    qualify: 'योग्य घोषित करें',
    seekClarification: 'स्पष्टीकरण माँगें',
    markNonResponsive: 'अननुक्रियाशील चिह्नित करें',
    escalate: 'आगे बढ़ाएँ',
    reasonRequired: 'प्रत्येक विकल्प के लिए कारण कोड आवश्यक है।',
    reasonCode: 'कारण कोड',
    justification: 'औचित्य',
    record: 'निर्णय दर्ज करें',
    recorded: 'निर्णय अभिलेख में दर्ज',
  },
  evidence: {
    title: 'साक्ष्य',
    assertions: '{{total}} में से {{sourced}} स्रोत-सहित',
    openDrawer: 'इस मान का साक्ष्य खोलें',
    document: 'दस्तावेज़',
    forensics: 'फ़ोरेंसिक निष्कर्ष',
    fusion: 'संयुक्त प्रायिकता',
    crossDoc: 'अंतर-दस्तावेज़ जाँच',
    rawPayload: 'मूल स्रोत पेलोड',
    storedNotice:
      'साक्ष्य कोष में ऑब्जेक्ट-लॉक के अंतर्गत संग्रहीत। यह दृश्य स्वयं अंकेक्षण अभिलेख में दर्ज होता है।',
    exportPack: 'अंकेक्षण रक्षा संकुल निर्यात करें (PDF)',
    noSignature: 'नहीं',
    signaturePresent: 'हस्ताक्षर उपस्थित',
    close: 'साक्ष्य बंद करें',
  },
  sources: {
    title: 'स्रोत स्थिति',
    ok: 'ठीक',
    degraded: 'अवनत',
    unreachable: 'अनुपलब्ध',
    pending: 'प्रतीक्षारत',
    humanTask: 'मानव कार्य',
    breaker: 'ब्रेकर',
    rung: 'पायदान',
  },
  run: {
    coverage: 'कवरेज',
    completedIn: '{{time}} में पूर्ण',
    running: 'सत्यापन जारी…',
  },
  states: {
    loading: 'लोड हो रहा है',
    errorTitle: 'कुछ लोड नहीं हो सका',
    retry: 'पुनः प्रयास',
    emptyTitle: 'अभी यहाँ कुछ नहीं',
  },
};
