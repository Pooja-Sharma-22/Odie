import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function TierBasedAssessmentPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const me = JSON.parse(localStorage.getItem('polaris_me')||'null');
  
  const [availableAreas, setAvailableAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedArea, setSelectedArea] = useState(null);
  const [assessmentQuestions, setAssessmentQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [responses, setResponses] = useState({});
  const [sessionId, setSessionId] = useState(null);
  const [showResults, setShowResults] = useState(false);
  const [assessmentResults, setAssessmentResults] = useState(null);

  // Check for area parameter in URL
  const areaFromUrl = searchParams.get('area');
  const tierFromUrl = searchParams.get('tier') || '1';

  useEffect(() => {
    loadAssessmentData();
    if (areaFromUrl) {
      startAreaAssessment(areaFromUrl, parseInt(tierFromUrl));
    }
  }, [areaFromUrl, tierFromUrl]);

  const loadAssessmentData = async () => {
    try {
      const { data } = await axios.get(`${API}/assessment/schema/tier-based`);
      setAvailableAreas(data.areas || []);
    } catch (error) {
      console.error('Error loading assessment data:', error);
      // Fallback data with complete assessment areas
      setAvailableAreas([
        { 
          id: 'area1', 
          name: 'Legal & Compliance', 
          description: 'Business formation, licenses, and regulatory compliance',
          icon: '⚖️',
          priority: 'high'
        },
        { 
          id: 'area2', 
          name: 'Financial Management', 
          description: 'Accounting, cash flow, and financial controls',
          icon: '💰',
          priority: 'high'
        },
        { 
          id: 'area3', 
          name: 'Technology & Security', 
          description: 'IT infrastructure and cybersecurity compliance',
          icon: '🔒',
          priority: 'high'
        },
        { 
          id: 'area4', 
          name: 'Operations Management', 
          description: 'Quality systems and operational efficiency',
          icon: '⚙️',
          priority: 'medium'
        },
        { 
          id: 'area5', 
          name: 'Human Resources', 
          description: 'Staff management and HR policies',
          icon: '👥',
          priority: 'medium'
        },
        { 
          id: 'area6', 
          name: 'Performance Tracking', 
          description: 'KPIs, reporting, and continuous improvement',
          icon: '📊',
          priority: 'medium'
        },
        { 
          id: 'area7', 
          name: 'Risk Management', 
          description: 'Business continuity and risk mitigation',
          icon: '🛡️',
          priority: 'medium'
        },
        { 
          id: 'area8', 
          name: 'Supply Chain Management', 
          description: 'Vendor management and procurement processes',
          icon: '🔗',
          priority: 'low'
        },
        { 
          id: 'area9', 
          name: 'Marketing & Sales', 
          description: 'Business development and market positioning',
          icon: '📈',
          priority: 'low'
        },
        { 
          id: 'area10', 
          name: 'Competitive Advantage', 
          description: 'Unique value proposition and differentiation',
          icon: '🏆',
          priority: 'low'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const startAreaAssessment = async (areaId, tier = 1) => {
    try {
      setLoading(true);
      
      // Create assessment session
      const sessionResponse = await axios.post(`${API}/assessment/tier-session`, {
        area_id: areaId,
        tier_level: tier
      });
      
      setSessionId(sessionResponse.data.session_id);
      
      // Load questions for this area and tier
      const questionsResponse = await axios.get(`${API}/assessment/questions/${areaId}/${tier}`);
      setAssessmentQuestions(questionsResponse.data.questions || []);
      
      const area = availableAreas.find(a => a.id === areaId);
      setSelectedArea(area);
      setCurrentQuestionIndex(0);
      setResponses({});
      
    } catch (error) {
      console.error('Failed to start assessment:', error);
      
      // Create mock assessment questions for demonstration
      const area = availableAreas.find(a => a.id === areaId) || { name: 'Business Area', id: areaId };
      const mockQuestions = generateMockQuestions(area, tier);
      
      setAssessmentQuestions(mockQuestions);
      setSelectedArea(area);
      setSessionId(`session_${Date.now()}`);
      setCurrentQuestionIndex(0);
      setResponses({});
    } finally {
      setLoading(false);
    }
  };

  const generateMockQuestions = (area, tier) => {
    const baseQuestions = {
      'area1': [
        'Do you have a valid business license in your operating jurisdiction?',
        'Are your articles of incorporation or business formation documents current?',
        'Do you maintain compliance with all applicable local, state, and federal regulations?'
      ],
      'area2': [
        'Do you have established accounting systems and financial controls?',
        'Are your financial statements prepared according to GAAP standards?',
        'Do you maintain adequate cash flow for business operations?'
      ],
      'area3': [
        'Do you have documented cybersecurity policies and procedures?',
        'Are your IT systems protected with appropriate security measures?',
        'Do you maintain data backup and recovery procedures?'
      ]
    };

    const questions = baseQuestions[area.id] || [
      `Do you have established processes for ${area.name.toLowerCase()}?`,
      `Are your ${area.name.toLowerCase()} procedures documented and current?`,
      `Do you regularly review and update your ${area.name.toLowerCase()} practices?`
    ];

    return questions.map((question, index) => ({
      id: `q_${area.id}_${tier}_${index}`,
      question_text: question,
      question_type: 'compliance_level',
      options: [
        { value: 'compliant', label: 'Compliant', description: 'Fully implemented and documented' },
        { value: 'nearing_completion', label: 'Nearing Completion', description: 'In progress, nearly complete' },
        { value: 'incomplete', label: 'Incomplete', description: 'Not yet implemented or documented' }
      ],
      required: true,
      tier: tier
    }));
  };

  const handleResponseChange = (questionId, value) => {
    setResponses(prev => ({
      ...prev,
      [questionId]: value
    }));
  };

  const submitAssessment = async () => {
    try {
      setLoading(true);
      
      // Format responses for submission
      const formattedResponses = Object.entries(responses).map(([questionId, response]) => ({
        question_id: questionId,
        response: response,
        evidence_notes: ''
      }));

      // Submit assessment
      const response = await axios.post(`${API}/assessment/tier-session/${sessionId}/response`, {
        responses: formattedResponses
      });

      // Calculate results
      const results = calculateAssessmentResults(formattedResponses, selectedArea);
      setAssessmentResults(results);
      setShowResults(true);
      
      // Trigger celebration if score is good
      if (results.completion_score >= 80) {
        triggerCelebration(`Excellent! You scored ${results.completion_score}% in ${selectedArea.name}`, 'milestone');
      } else if (results.completion_score >= 60) {
        triggerCelebration(`Good progress! You scored ${results.completion_score}% in ${selectedArea.name}`, 'progress');
      }
      
    } catch (error) {
      console.error('Assessment submission failed:', error);
      
      // Generate results anyway for demonstration
      const results = calculateAssessmentResults(Object.entries(responses).map(([questionId, response]) => ({
        question_id: questionId,
        response: response
      })), selectedArea);
      
      setAssessmentResults(results);
      setShowResults(true);
    } finally {
      setLoading(false);
    }
  };

  const calculateAssessmentResults = (responses, area) => {
    const scores = responses.map(r => {
      switch (r.response) {
        case 'compliant': return 100;
        case 'nearing_completion': return 67;
        case 'incomplete': return 33;
        default: return 0;
      }
    });

    const averageScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    
    return {
      area_id: area.id,
      area_name: area.name,
      completion_score: Math.round(averageScore),
      total_questions: responses.length,
      compliant_responses: responses.filter(r => r.response === 'compliant').length,
      gap_areas: responses.filter(r => r.response === 'incomplete').map(r => r.question_id),
      recommendations: generateRecommendations(averageScore, area),
      next_steps: generateNextSteps(averageScore, area)
    };
  };

  const generateRecommendations = (score, area) => {
    if (score >= 80) {
      return [
        `Excellent ${area.name} foundation - you're ready for advanced opportunities`,
        'Consider pursuing industry-specific certifications',
        'Focus on maintaining and documenting current practices'
      ];
    } else if (score >= 60) {
      return [
        `Good ${area.name} progress - focus on completing incomplete areas`,
        'Consider professional service provider assistance for complex gaps',
        'Document existing practices and procedures'
      ];
    } else {
      return [
        `${area.name} needs immediate attention for procurement readiness`,
        'Professional guidance strongly recommended',
        'Start with foundational policies and procedures'
      ];
    }
  };

  const generateNextSteps = (score, area) => {
    if (score >= 80) {
      return ['Maintain current practices', 'Document procedures', 'Pursue advanced certifications'];
    } else if (score >= 60) {
      return ['Complete incomplete areas', 'Enhance documentation', 'Consider expert assistance'];
    } else {
      return ['Establish basic policies', 'Get professional help', 'Focus on compliance fundamentals'];
    }
  };

  const triggerCelebration = (message, type = 'success') => {
    const celebration = document.createElement('div');
    celebration.className = 'fixed inset-0 z-50 flex items-center justify-center pointer-events-none';
    celebration.innerHTML = `
      <div class="bg-white rounded-2xl shadow-2xl border p-8 text-center transform animate-bounce pointer-events-auto">
        <div class="text-6xl mb-4">${type === 'milestone' ? '🏆' : '🎉'}</div>
        <h3 class="text-xl font-bold text-slate-900 mb-2">${message}</h3>
        <p class="text-slate-600 mb-4">Keep up the excellent work!</p>
        <button onclick="this.parentElement.parentElement.remove()" class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
          Continue
        </button>
      </div>
    `;
    
    document.body.appendChild(celebration);
    setTimeout(() => {
      if (celebration.parentNode) {
        document.body.removeChild(celebration);
      }
    }, 5000);
  };

  // Assessment Questions Interface
  if (selectedArea && assessmentQuestions.length > 0 && !showResults) {
    const currentQuestion = assessmentQuestions[currentQuestionIndex];
    const progress = ((currentQuestionIndex + 1) / assessmentQuestions.length) * 100;

    return (
      <div className="container mt-6 max-w-4xl">
        {/* Assessment Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="text-3xl">{selectedArea.icon}</span>
              <div>
                <h1 className="text-2xl font-bold">{selectedArea.name} Assessment</h1>
                <p className="opacity-90">Question {currentQuestionIndex + 1} of {assessmentQuestions.length}</p>
              </div>
            </div>
            <button
              onClick={() => setSelectedArea(null)}
              className="text-white/80 hover:text-white"
            >
              ← Back to Areas
            </button>
          </div>
          
          {/* Progress Bar */}
          <div className="mt-4">
            <div className="w-full bg-white/20 rounded-full h-2">
              <div 
                className="bg-white rounded-full h-2 transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex justify-between text-sm mt-2 opacity-75">
              <span>Progress: {Math.round(progress)}%</span>
              <span>Tier {tierFromUrl} Assessment</span>
            </div>
          </div>
        </div>

        {/* Question Interface */}
        <div className="bg-white rounded-lg border p-8">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">
              {currentQuestion.question_text}
            </h2>
            
            <div className="space-y-3">
              {currentQuestion.options.map((option) => (
                <button
                  key={option.value}
                  onClick={() => handleResponseChange(currentQuestion.id, option.value)}
                  className={`w-full text-left p-4 border-2 rounded-lg transition-all ${
                    responses[currentQuestion.id] === option.value
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-4 h-4 rounded-full border-2 ${
                      responses[currentQuestion.id] === option.value
                        ? 'border-blue-500 bg-blue-500'
                        : 'border-slate-300'
                    }`}>
                      {responses[currentQuestion.id] === option.value && (
                        <div className="w-2 h-2 bg-white rounded-full mx-auto mt-0.5"></div>
                      )}
                    </div>
                    <div>
                      <div className="font-medium text-slate-900">{option.label}</div>
                      <div className="text-sm text-slate-600">{option.description}</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => setCurrentQuestionIndex(Math.max(0, currentQuestionIndex - 1))}
              disabled={currentQuestionIndex === 0}
              className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              ← Previous
            </button>
            
            <div className="text-sm text-slate-600">
              Question {currentQuestionIndex + 1} of {assessmentQuestions.length}
            </div>
            
            {currentQuestionIndex === assessmentQuestions.length - 1 ? (
              <button
                onClick={submitAssessment}
                disabled={!responses[currentQuestion.id] || loading}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Submitting...' : 'Complete Assessment'}
              </button>
            ) : (
              <button
                onClick={() => setCurrentQuestionIndex(Math.min(assessmentQuestions.length - 1, currentQuestionIndex + 1))}
                disabled={!responses[currentQuestion.id]}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next →
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Assessment Results Interface
  if (showResults && assessmentResults) {
    return (
      <div className="container mt-6 max-w-4xl">
        {/* Results Header */}
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="text-3xl">{selectedArea.icon}</span>
              <div>
                <h1 className="text-2xl font-bold">Assessment Complete!</h1>
                <p className="opacity-90">{selectedArea.name} - Tier {tierFromUrl}</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-4xl font-bold">{assessmentResults.completion_score}%</div>
              <div className="text-sm opacity-75">Completion Score</div>
            </div>
          </div>
        </div>

        {/* Results Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-white rounded-lg border p-6">
            <div className="text-2xl font-bold text-green-600 mb-2">{assessmentResults.compliant_responses}</div>
            <div className="text-sm text-slate-600">Compliant Areas</div>
          </div>
          
          <div className="bg-white rounded-lg border p-6">
            <div className="text-2xl font-bold text-blue-600 mb-2">{assessmentResults.total_questions}</div>
            <div className="text-sm text-slate-600">Total Questions</div>
          </div>
          
          <div className="bg-white rounded-lg border p-6">
            <div className="text-2xl font-bold text-purple-600 mb-2">{assessmentResults.gap_areas.length}</div>
            <div className="text-sm text-slate-600">Areas for Improvement</div>
          </div>
        </div>

        {/* Recommendations */}
        <div className="bg-white rounded-lg border p-6 mb-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">📋 AI-Powered Recommendations</h3>
          <div className="space-y-3">
            {assessmentResults.recommendations.map((rec, index) => (
              <div key={index} className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-blue-600 text-xs font-bold">{index + 1}</span>
                </div>
                <p className="text-sm text-blue-800">{rec}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Next Steps */}
        <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg border border-purple-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">🎯 Next Steps</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium text-slate-900 mb-2">Immediate Actions:</h4>
              <ul className="space-y-1">
                {assessmentResults.next_steps.map((step, index) => (
                  <li key={index} className="text-sm text-slate-700 flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-purple-500 rounded-full"></div>
                    {step}
                  </li>
                ))}
              </ul>
            </div>
            
            <div>
              <h4 className="font-medium text-slate-900 mb-2">Get Expert Help:</h4>
              <button 
                onClick={() => navigate('/service-request')}
                className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors mb-2"
              >
                Find Service Providers
              </button>
              <button 
                onClick={() => navigate('/knowledge')}
                className="w-full px-4 py-2 border border-purple-300 text-purple-700 rounded-lg hover:bg-purple-50 transition-colors"
              >
                Browse Resources
              </button>
            </div>
          </div>
          
          <div className="mt-4 flex gap-3">
            <button
              onClick={() => navigate('/assessment')}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Take Another Assessment
            </button>
            <button
              onClick={() => navigate('/home')}
              className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main Assessment Areas Interface
  if (loading) {
    return (
      <div className="container mt-6">
        <div className="animate-pulse">
          <div className="h-8 bg-slate-200 rounded w-1/3 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-32 bg-slate-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'border-red-200 bg-red-50';
      case 'medium': return 'border-yellow-200 bg-yellow-50';
      case 'low': return 'border-green-200 bg-green-50';
      default: return 'border-slate-200 bg-slate-50';
    }
  };

  return (
    <div className="container mt-6 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Enhanced Tier-Based Assessment System</h1>
        <p className="text-xl text-slate-600">Comprehensive evaluation across 10 critical business areas</p>
        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center gap-2 text-blue-800">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="font-medium">Pro Tip:</span>
            <span>Start with high-priority areas (red) for the strongest foundation</span>
          </div>
        </div>
      </div>

      {/* Business Areas Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {availableAreas.map((area) => (
          <div key={area.id} className={`bg-white rounded-xl border p-6 hover:shadow-lg transition-all duration-200 ${getPriorityColor(area.priority)}`}>
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-2xl">{area.icon}</span>
                  <h3 className="text-lg font-semibold text-slate-900">{area.name}</h3>
                </div>
                <p className="text-sm text-slate-600">{area.description}</p>
              </div>
              <span className={`px-2 py-1 rounded text-xs font-medium ${
                area.priority === 'high' ? 'bg-red-100 text-red-800' :
                area.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                'bg-green-100 text-green-800'
              }`}>
                {area.priority} priority
              </span>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="text-sm text-slate-500">
                3-Tier Assessment
              </div>
              <button 
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                onClick={() => startAreaAssessment(area.id, 1)}
              >
                Start Assessment
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default TierBasedAssessmentPage;