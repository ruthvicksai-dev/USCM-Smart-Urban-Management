
var USCMComplaintAnalyzer = Class.create();

USCMComplaintAnalyzer.prototype = {

    initialize: function() {
    },

    analyze: function(title, description) {

        var text = (String(title || '') + ' ' +
            String(description || '')).toLowerCase();

        var result = {
            category: '',
            severity: 'medium',
            confidence: 0,
            summary: '',
            ai_status: 'manual_review',
            manual_review: true
        };

        // 1. Category classification
        // Strong keywords receive higher confidence.

        var categories = [
            {
                name: 'Water',
                keywords: [
                    'water pipeline',
                    'pipe burst',
                    'water supply',
                    'water pump',
                    'water tank',
                    'water leakage',
                    'water',
                    'pipeline',
                    'leakage'
                ],
                strong: [
                    'water pipeline',
                    'pipe burst',
                    'water supply',
                    'water pump',
                    'water tank',
                    'water leakage',
                    'pipeline leakage'
                ]
            },
            {
                name: 'Power',
                keywords: [
                    'streetlight',
                    'street light',
                    'transformer',
                    'electric pole',
                    'power outage',
                    'power cut',
                    'exposed live wire',
                    'electricity',
                    'electrical',
                    'power'
                ],
                strong: [
                    'streetlight',
                    'street light',
                    'transformer',
                    'electric pole',
                    'power outage',
                    'power cut',
                    'exposed live wire'
                ]
            },
            {
                name: 'Roads',
                keywords: [
                    'pothole',
                    'road damage',
                    'damaged road',
                    'broken road',
                    'road crack',
                    'footpath',
                    'road'
                ],
                strong: [
                    'pothole',
                    'road damage',
                    'damaged road',
                    'broken road',
                    'road crack'
                ]
            },
            {
                name: 'Sanitation',
                keywords: [
                    'garbage collection',
                    'waste collection',
                    'garbage',
                    'waste',
                    'overflowing bin',
                    'sewage',
                    'drainage blockage',
                    'drain blockage',
                    'litter',
                    'sanitation'
                ],
                strong: [
                    'garbage collection',
                    'waste collection',
                    'overflowing bin',
                    'sewage',
                    'drainage blockage',
                    'drain blockage'
                ]
            },
            {
                name: 'General Maintenance',
                keywords: [
                    'public facility',
                    'park maintenance',
                    'broken bench',
                    'damaged bench',
                    'public property',
                    'facility maintenance',
                    'general maintenance',
                    'maintenance'
                ],
                strong: [
                    'public facility',
                    'park maintenance',
                    'broken bench',
                    'damaged bench',
                    'facility maintenance'
                ]
            }
        ];

        var bestScore = 0;
        var secondScore = 0;
        var bestCategory = '';

        for (var i = 0; i < categories.length; i++) {

            var matchedCount = 0;
            var strongMatch = false;

            for (var j = 0;
                j < categories[i].keywords.length;
                j++) {

                if (text.indexOf(
                    categories[i].keywords[j]) !== -1) {

                    matchedCount++;
                }
            }

            for (var k = 0;
                k < categories[i].strong.length;
                k++) {

                if (text.indexOf(
                    categories[i].strong[k]) !== -1) {

                    strongMatch = true;
                    break;
                }
            }

            var score = 0;

            if (matchedCount > 0) {

                score = strongMatch ? 85 : 70;

                if (matchedCount >= 2) {
                    score = 95;
                }

                if (score > bestScore) {

                    secondScore = bestScore;
                    bestScore = score;
                    bestCategory = categories[i].name;

                } else if (score > secondScore) {

                    secondScore = score;
                }
            }
        }

        result.category = bestCategory;
        result.confidence = bestScore;

        // 2. Severity assessment

        if (/\b(critical|emergency|immediate danger|major flooding|collapsed|exposed live wire)\b/.test(text)) {

            result.severity = 'critical';

        } else if (/\b(major|severe|burst|overflow|outage|heavy leakage)\b/.test(text)) {

            result.severity = 'high';

        } else if (/\b(minor|small|slight)\b/.test(text)) {

            result.severity = 'low';

        } else {

            result.severity = 'medium';
        }

        // 3. Manual review decision

        if (bestScore >= 80 &&
            bestScore > secondScore &&
            result.severity !== 'critical') {

            result.ai_status = 'completed';
            result.manual_review = false;

        } else {

            result.ai_status = 'manual_review';
            result.manual_review = true;
        }

        // 4. Complaint summary

        if (result.category) {

            result.summary =
                'Suggested service category: ' +
                result.category +
                '. Estimated severity: ' +
                result.severity +
                '. Rule-based confidence score: ' +
                result.confidence +
                '/100. ';

        } else {

            result.summary =
                'Service category could not be determined. ';
        }

        if (result.manual_review) {

            result.summary +=
                'Manual assessment is required.';

        } else {

            result.summary +=
                'Recommended for departmental assessment.';
        }

        return result;
    },

    type: 'USCMComplaintAnalyzer'
};
