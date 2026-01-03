// Unit toggle functionality
document.querySelectorAll('.toggle-btn').forEach(button => {
    button.addEventListener('click', function() {
        const unit = this.dataset.unit;
        const category = this.dataset.for;
        
        // Update button states
        const parentGroup = this.parentElement;
        parentGroup.querySelectorAll('.toggle-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        this.classList.add('active');
        
        // Show/hide appropriate input fields
        const metricInput = document.getElementById(`${category}-metric`);
        const usInput = document.getElementById(`${category}-us`);
        
        if (unit === 'metric') {
            metricInput.classList.add('active');
            usInput.classList.remove('active');
            // Clear US inputs
            usInput.querySelectorAll('input').forEach(input => input.value = '');
        } else {
            usInput.classList.add('active');
            metricInput.classList.remove('active');
            // Clear metric inputs
            metricInput.querySelectorAll('input').forEach(input => input.value = '');
        }
    });
});

// Form submission
document.getElementById('calculator-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    // Gather form data
    const formData = new FormData(this);
    
    // Determine which height unit is active
    const heightMetricActive = document.getElementById('height-metric').classList.contains('active');
    const heightUnit = heightMetricActive ? 'metric' : 'us';
    
    // Determine which weight unit is active
    const weightMetricActive = document.getElementById('weight-metric').classList.contains('active');
    const weightUnit = weightMetricActive ? 'metric' : 'us';
    
    // Build request payload
    const payload = {
        gender: formData.get('gender'),
        age: parseInt(formData.get('age')),
        height_unit: heightUnit,
        weight_unit: weightUnit,
        activity_level: formData.get('activity_level')
    };
    
    // Add height data based on unit
    if (heightUnit === 'metric') {
        payload.height_cm = parseFloat(formData.get('height_cm'));
    } else {
        payload.height_feet = parseInt(formData.get('height_feet'));
        payload.height_inches = parseFloat(formData.get('height_inches'));
    }
    
    // Add weight data based on unit
    if (weightUnit === 'metric') {
        payload.weight_kg = parseFloat(formData.get('weight_kg'));
    } else {
        payload.weight_lbs = parseFloat(formData.get('weight_lbs'));
    }
    
    // Validate required fields
    if (!validatePayload(payload)) {
        alert('Please fill in all required fields');
        return;
    }
    
    try {
        // Send POST request to backend
        const response = await fetch('/calculate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });
        
        if (!response.ok) {
            throw new Error('Calculation failed');
        }
        
        const results = await response.json();
        
        // Display results
        displayResults(results);
        
        // Scroll to results
        document.getElementById('results').scrollIntoView({ 
            behavior: 'smooth',
            block: 'nearest'
        });
        
    } catch (error) {
        console.error('Error:', error);
        alert('An error occurred. Please check your inputs and try again.');
    }
});

// Validate payload
function validatePayload(payload) {
    if (!payload.age || payload.age < 1) return false;
    
    if (payload.height_unit === 'metric') {
        if (!payload.height_cm || payload.height_cm < 1) return false;
    } else {
        if (!payload.height_feet || payload.height_feet < 1) return false;
        if (payload.height_inches === null || payload.height_inches === undefined) return false;
    }
    
    if (payload.weight_unit === 'metric') {
        if (!payload.weight_kg || payload.weight_kg < 1) return false;
    } else {
        if (!payload.weight_lbs || payload.weight_lbs < 1) return false;
    }
    
    return true;
}

// Display results in the UI
function displayResults(results) {
    // Maintenance
    document.getElementById('maintenance-calories').textContent = results.maintenance.calories;
    document.getElementById('maintenance-protein').textContent = results.maintenance.macros.protein;
    document.getElementById('maintenance-fat').textContent = results.maintenance.macros.fat;
    document.getElementById('maintenance-carbs').textContent = results.maintenance.macros.carbs;
    
    // Fat Loss
    document.getElementById('fat-loss-calories').textContent = results.fat_loss.calories;
    document.getElementById('fat-loss-protein').textContent = results.fat_loss.macros.protein;
    document.getElementById('fat-loss-fat').textContent = results.fat_loss.macros.fat;
    document.getElementById('fat-loss-carbs').textContent = results.fat_loss.macros.carbs;
    
    // Muscle Gain
    document.getElementById('muscle-gain-calories').textContent = results.muscle_gain.calories;
    document.getElementById('muscle-gain-protein').textContent = results.muscle_gain.macros.protein;
    document.getElementById('muscle-gain-fat').textContent = results.muscle_gain.macros.fat;
    document.getElementById('muscle-gain-carbs').textContent = results.muscle_gain.macros.carbs;
    
    // Show results section
    document.getElementById('results').classList.remove('hidden');
}
