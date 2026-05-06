// Using PurgoMalum API (free, no API key required)
export const checkProfanityWithPurgoMalum = async (text) => {
    if (!text || text.trim() === '') {
        return {
            hasProfanity: false,
            cleanText: text,
            originalText: text,
            error: null
        };
    }

    try {
        // PurgoMalum API endpoint
        const response = await fetch(
            `https://www.purgomalum.com/service/json?text=${encodeURIComponent(text)}`
        );

        if (!response.ok) {
            throw new Error('Failed to check profanity');
        }

        const data = await response.json();

        // Check if the text was modified (profanity was found and replaced)
        const hasProfanity = data.result !== text;

        return {
            hasProfanity,
            cleanText: data.result,
            originalText: text,
            error: null
        };
    } catch (error) {
        console.error('PurgoMalum API error:', error);
        // Fallback - allow the post if API fails (or you can block)
        return {
            hasProfanity: false,
            cleanText: text,
            originalText: text,
            error: error.message
        };
    }
};

// Alternative: Check multiple fields at once
export const checkMultipleFields = async (fields) => {
    const results = {};
    let hasAnyProfanity = false;

    for (const [key, value] of Object.entries(fields)) {
        const result = await checkProfanityWithPurgoMalum(value);
        results[key] = result;
        if (result.hasProfanity) {
            hasAnyProfanity = true;
        }
    }

    return {
        hasProfanity: hasAnyProfanity,
        results
    };
};