let swotChartInstance = null;

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('idea-form');
    const input = document.getElementById('idea-input');
    const loading = document.getElementById('loading');
    const errorMsg = document.getElementById('error-message');
    const inputSection = document.getElementById('input-section');
    const resultsSection = document.getElementById('results-section');
    const resetBtn = document.getElementById('reset-btn');
    const submitBtn = document.getElementById('submit-btn');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const idea = input.value.trim();
        if (!idea) return;

        // UI transition to loading state
        errorMsg.classList.add('hidden');
        submitBtn.disabled = true;
        // Fade out form lightly
        form.style.opacity = '0.5';
        loading.classList.remove('hidden');

        try {
            const response = await fetch('/api/analyze', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ idea })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to analyze idea.');
            }

            // Populate Results
            populateResults(data);

            // Hide Input, Show Results
            inputSection.classList.add('hidden');
            resultsSection.classList.remove('hidden');

        } catch (error) {
            errorMsg.textContent = error.message;
            errorMsg.classList.remove('hidden');
        } finally {
            form.style.opacity = '1';
            submitBtn.disabled = false;
            loading.classList.add('hidden');
        }
    });

    resetBtn.addEventListener('click', () => {
        // Clear input and toggle sections
        input.value = '';
        resultsSection.classList.add('hidden');
        inputSection.classList.remove('hidden');
        
        // Reset Score circle animation
        const circlePath = document.getElementById('score-circle-path');
        if(circlePath) circlePath.setAttribute('stroke-dasharray', `0, 100`);
        const trendCirclePath = document.getElementById('trend-circle-path');
        if(trendCirclePath) trendCirclePath.setAttribute('stroke-dasharray', `0, 100`);
    });

    function populateResults(data) {
        document.getElementById('res-target-users').textContent = data.target_users || 'N/A';
        document.getElementById('res-problem').textContent = data.problem_statement || 'N/A';
        document.getElementById('res-market').textContent = data.market_potential || 'N/A';
        document.getElementById('res-suggestions').textContent = data.improvement_suggestions || 'N/A';
        
        // Score Animation
        const score = data.idea_score || 0;
        const circlePath = document.getElementById('score-circle-path');
        if(circlePath) {
            document.getElementById('score-text').textContent = score;
            circlePath.classList.remove('score-high', 'score-med', 'score-low');
            if (score >= 75) circlePath.classList.add('score-high');
            else if (score >= 50) circlePath.classList.add('score-med');
            else circlePath.classList.add('score-low');
        }
        
        const trendScore = data.trend_score || 0;
        const trendCirclePath = document.getElementById('trend-circle-path');
        if (trendCirclePath) {
            document.getElementById('trend-text').textContent = trendScore;
            trendCirclePath.classList.remove('score-high', 'score-med', 'score-low');
            if (trendScore >= 75) trendCirclePath.classList.add('score-high');
            else if (trendScore >= 50) trendCirclePath.classList.add('score-med');
            else trendCirclePath.classList.add('score-low');
        }

        // Trigger animation after slight delay
        setTimeout(() => {
            if (circlePath) circlePath.setAttribute('stroke-dasharray', `${score}, 100`);
            if (trendCirclePath) trendCirclePath.setAttribute('stroke-dasharray', `${trendScore}, 100`);
        }, 100);

        // Function to populate generic string lists safely
        const populateList = (elementId, items) => {
            const listEl = document.getElementById(elementId);
            if (!listEl) return;
            listEl.innerHTML = '';
            if (items && Array.isArray(items) && items.length > 0) {
                items.forEach(item => {
                    const li = document.createElement('li');
                    li.textContent = item;
                    listEl.appendChild(li);
                });
            } else {
                listEl.innerHTML = '<li>No data found.</li>';
            }
        };

        // SWOT
        if (data.swot_analysis) {
            populateList('res-strengths', data.swot_analysis.strengths);
            populateList('res-weaknesses', data.swot_analysis.weaknesses);
            populateList('res-opportunities', data.swot_analysis.opportunities);
            populateList('res-threats', data.swot_analysis.threats);
        }

        // Visual SWOT Chart.js Radar
        if (data.swot_scores) {
            const ctx = document.getElementById('swotChart').getContext('2d');
            if (swotChartInstance) swotChartInstance.destroy(); // Clear old chart
            
            swotChartInstance = new Chart(ctx, {
                type: 'radar',
                data: {
                    labels: ['Strengths', 'Opportunities', 'Weaknesses', 'Threats'],
                    datasets: [{
                        label: 'Intensity Profile',
                        data: [
                            data.swot_scores.strengths || 0,
                            data.swot_scores.opportunities || 0,
                            data.swot_scores.weaknesses || 0,
                            data.swot_scores.threats || 0
                        ],
                        backgroundColor: 'rgba(139, 92, 246, 0.4)', // Accent color
                        borderColor: 'rgba(139, 92, 246, 1)',
                        pointBackgroundColor: 'rgba(139, 92, 246, 1)',
                        borderWidth: 2,
                    }]
                },
                options: {
                    scales: {
                        r: {
                            angleLines: { color: 'rgba(255, 255, 255, 0.2)' },
                            grid: { color: 'rgba(255, 255, 255, 0.2)' },
                            pointLabels: { color: '#f8fafc', font: { size: 14, family: "'Inter', sans-serif" } },
                            ticks: { display: false, min: 0, max: 10 }
                        }
                    },
                    plugins: {
                        legend: { display: false }
                    }
                }
            });
        }

        // Failure Risks
        populateList('res-risks', data.failure_risks);

        // Competitors List
        const compList = document.getElementById('res-competitors');
        if(compList) {
            compList.innerHTML = ''; 
            if (data.competitors && Array.isArray(data.competitors) && data.competitors.length > 0) {
                data.competitors.forEach(comp => {
                    const li = document.createElement('li');
                    li.innerHTML = `<strong>${comp.name}</strong> ${comp.description}`;
                    compList.appendChild(li);
                });
            } else {
                compList.innerHTML = '<li>No direct competitors found.</li>';
            }
        }
    }
});
