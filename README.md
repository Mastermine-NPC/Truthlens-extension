# TruthLens Extension

> Browser extension that helps users identify misleading information, AI-generated misinformation, pseudoscientific claims, and potentially manipulated content while browsing the web.

## Overview

TruthLens is an open-source browser extension designed to assist users in evaluating the credibility of textual information found on the Internet.

Instead of telling users what to believe, TruthLens provides an objective AI-assisted analysis that highlights claims according to their evidential support.

The extension is part of the **TruthLens ecosystem**, which also includes a community platform where users collaboratively discuss, verify, and analyze online information.

---

## Features

* Highlight suspicious or questionable claims directly on any webpage.
* AI-powered semantic analysis using the Groq API.
* Scientific reasoning and objective explanations.
* Interactive floating tooltips with detailed analysis.
* Color-coded credibility indicators.

### Classification

🟢 **Green**

Claims supported by scientific evidence or reliable consensus.

Example:

> Chamomile may help promote relaxation.

---

🟡 **Yellow**

Claims with limited, inconclusive or insufficient evidence.

Example:

> Drinking chamomile tea after every meal improves digestion.

---

🔴 **Red**

Misleading, exaggerated or unsupported claims.

Example:

> Chamomile cures chronic insomnia.

---

## How it works

1. Browse any webpage.
2. Select a paragraph or sentence.
3. Click the **Verify** button.
4. TruthLens sends the selected text to the AI model through the Groq API.
5. The response is processed and the extension highlights the content.
6. Hover over highlighted text to display:

* Confidence percentage
* Objective explanation
* Scientific reasoning
* Context and possible misinformation indicators

---

## Installation

Clone the repository.

```bash
git clone git@github.com:Mastermine-NPC/Truthlens-extension.git
```

Open your browser.

Enable **Developer Mode**.

Go to:

```
chrome://extensions
```

Select:

```
Load unpacked
```

Choose the project folder.

The extension will be installed.

---

# Configuration

TruthLens does not include an API key.

You must create the following file:

```
config/config.js
```

Contents:

```javascript
window.TruthLensConfig = {

    API_KEY: "",

    MODELS: [

        "llama-3.1-8b-instant",

        "llama3-70b-8192"

    ]

};
```

---

## Getting a Groq API Key

1. Create an account at

https://console.groq.com/

2. Navigate to **API Keys**.

3. Create a new API Key.

4. Copy the generated key.

5. Paste it into:

```javascript
window.TruthLensConfig = {

    API_KEY: "YOUR_GROQ_API_KEY",

    MODELS: [

        "llama-3.1-8b-instant",

        "llama3-70b-8192"

    ]

};
```

> Never commit your API key to GitHub.

The file `config/config.js` is ignored through `.gitignore`.

---

## Technologies

* JavaScript
* Chrome Extension Manifest V3
* Groq API
* Llama 3 Models
* HTML5
* CSS3

---

## Roadmap

* Community verification platform
* User reputation system
* Source credibility scoring
* Fact-check database
* Scientific citation integration
* Multi-language support
* Image Deepfake detection
* Video Deepfake detection
* AI-generated content detection
* Browser support for Firefox and Edge

---

## Philosophy

TruthLens is **not** intended to replace critical thinking.

Its goal is to provide transparent, explainable and evidence-based assistance so users can make more informed decisions when consuming information online.

Rather than deciding what is "true", TruthLens evaluates how well a claim is supported by available evidence and highlights statements that deserve closer inspection.

---

## License

MIT License
