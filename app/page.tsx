'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  ChevronLeft,
  ChevronRight,
  Send,
  Paperclip,
  FileText,
  Search,
  Plus,
  Edit,
  Check,
  X,
  Loader2,
  Upload,
  Download,
  Copy,
  Eye,
  Filter,
  Calendar,
  DollarSign,
  AlertCircle,
  CheckCircle,
  Clock,
  Brain,
  Sparkles
} from 'lucide-react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'

// ============================================
// TYPESCRIPT INTERFACES FROM ACTUAL SCHEMAS
// ============================================

// RFX Orchestrator Agent Response
interface OrchestratorResult {
  workflow_status: string
  current_step: string
  completed_steps: string[]
  pending_steps: string[]
  aggregated_proposal: {
    requirements: any
    category_intelligence: any
    compliance: any
    draft_content: any
    quality_review: any
  }
  final_proposal: {
    title: string
    sections: any
    metadata: any
  }
  next_actions: string[]
  user_message: string
}

// Requirement Extraction Response
interface RequirementExtractionResult {
  extracted_fields: {
    category: string
    scope: string
    budget: string
    timeline: string
    compliance_needs: any[]
    evaluation_criteria: any[]
    submission_requirements: any[]
  }
  missing_inputs: string[]
  clarifying_questions: string[]
  document_summary: string
  confidence_score: number
}

// Category Intelligence Response
interface CategoryIntelligenceResult {
  category_classification: {
    primary_category: string
    sub_categories: any[]
    region: string
  }
  template_structure: {
    sections: any[]
    mandatory_sections: any[]
    optional_sections: any[]
  }
  standard_clauses: any[]
  best_practices: any[]
  regional_considerations: any[]
  recommendations: any[]
}

// Compliance & Policy Response
interface ComplianceResult {
  regulatory_requirements: any[]
  legal_clauses: any[]
  policy_requirements: any[]
  esg_standards: any[]
  compliance_gaps: string[]
  conflicts: any[]
  risk_assessment: {
    risk_level: string
    identified_risks: string[]
    mitigation_strategies: string[]
  }
  recommendations: string[]
}

// Drafting Agent Response
interface DraftingResult {
  proposal_content: {
    executive_summary: string
    understanding_of_requirements: string
    proposed_solution: string
    scope_of_work: string
    timeline_and_milestones: string
    team_and_resources: string
    technical_specifications: string
    pricing_and_terms: string
    compliance_and_certifications: string
    risk_management: string
    quality_assurance: string
    references_and_case_studies: string
    terms_and_conditions: string
  }
  tone_settings: {
    formality: string
    style: string
  }
  word_count: {
    total: number
    by_section: Record<string, number>
  }
  recommendations: string[]
  modification_notes: string[]
}

// Review & Quality Response
interface ReviewQualityResult {
  completeness_check: {
    all_sections_present: boolean
    missing_sections: string[]
    incomplete_sections: any[]
    completeness_score: number
  }
  consistency_check: {
    contradictions: any[]
    formatting_issues: any[]
    consistency_score: number
  }
  field_validation: {
    missing_required_fields: string[]
    weak_content_areas: string[]
    validation_score: number
  }
  quality_score: {
    overall_score: number
    breakdown: {
      completeness: number
      consistency: number
      professionalism: number
      technical_accuracy: number
      compliance: number
      readability: number
    }
  }
  improvement_suggestions: Array<{
    section: string
    issue: string
    suggestion: string
    priority: string
  }>
  approval_status: string
  reviewer_notes: string[]
}

// Chat Message Interface
interface ChatMessage {
  id: string
  role: 'user' | 'agent'
  content: string
  timestamp: Date
  agentName?: string
  isStreaming?: boolean
}

// Proposal Interface
interface Proposal {
  id: string
  name: string
  customer: string
  category: string
  value: string
  status: 'draft' | 'approved' | 'in_progress'
  createdDate: Date
  lastModified: Date
  content?: DraftingResult
  qualityScore?: number
}

// Agent IDs
const AGENT_IDS = {
  ORCHESTRATOR: '697a6ce0661cf9629c803471',
  REQUIREMENT_EXTRACTION: '697a6c3cde27522f82687fc7',
  CATEGORY_INTELLIGENCE: '697a6c59de27522f82687fc8',
  COMPLIANCE_POLICY: '697a6c73e9dfd004f50c98c9',
  DRAFTING: '697a6c91de27522f82687fd0',
  REVIEW_QUALITY: '697a6cbade27522f82687fd1'
}

// ============================================
// SUB-COMPONENTS (defined outside Home)
// ============================================

function QuickActionChip({ icon: Icon, label, onClick }: { icon: any; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 px-4 py-2 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-full text-sm text-blue-700 transition-colors"
    >
      <Icon className="w-4 h-4" />
      <span>{label}</span>
    </button>
  )
}

function ChatBubble({ message, isUser }: { message: ChatMessage; isUser: boolean }) {
  return (
    <div className={cn('flex gap-3 mb-4', isUser ? 'justify-end' : 'justify-start')}>
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
          <Sparkles className="w-4 h-4 text-white" />
        </div>
      )}
      <div className={cn('max-w-[70%] rounded-lg px-4 py-3', isUser ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-900')}>
        {!isUser && message.agentName && (
          <div className="text-xs font-semibold mb-1 text-blue-600">{message.agentName}</div>
        )}
        <div className="text-sm whitespace-pre-wrap">{message.content}</div>
        <div className={cn('text-xs mt-1', isUser ? 'text-blue-100' : 'text-gray-500')}>
          {message.timestamp.toLocaleTimeString()}
        </div>
      </div>
      {isUser && (
        <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center flex-shrink-0">
          <span className="text-sm font-semibold text-gray-700">U</span>
        </div>
      )}
    </div>
  )
}

function ProposalCard({ proposal, onClick }: { proposal: Proposal; onClick: () => void }) {
  const statusColors = {
    draft: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    approved: 'bg-green-100 text-green-800 border-green-300',
    in_progress: 'bg-blue-100 text-blue-800 border-blue-300'
  }

  return (
    <div
      onClick={onClick}
      className="p-4 border border-gray-200 rounded-lg hover:border-blue-400 hover:bg-blue-50 cursor-pointer transition-all"
    >
      <div className="flex items-start justify-between mb-2">
        <h3 className="font-semibold text-gray-900 text-sm">{proposal.name}</h3>
        <Badge className={cn('text-xs border', statusColors[proposal.status])}>
          {proposal.status}
        </Badge>
      </div>
      <div className="space-y-1 text-xs text-gray-600">
        <div className="flex items-center gap-2">
          <span className="font-medium">Customer:</span>
          <span>{proposal.customer}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-medium">Category:</span>
          <span>{proposal.category}</span>
        </div>
        <div className="flex items-center gap-2">
          <DollarSign className="w-3 h-3" />
          <span>{proposal.value}</span>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="w-3 h-3" />
          <span>{proposal.lastModified.toLocaleDateString()}</span>
        </div>
      </div>
    </div>
  )
}

function SectionProgressIndicator({ sections, currentSection }: { sections: string[]; currentSection: string }) {
  return (
    <div className="space-y-2">
      {sections.map((section, index) => {
        const isComplete = sections.indexOf(currentSection) > index
        const isCurrent = section === currentSection
        const isPending = sections.indexOf(currentSection) < index

        return (
          <div key={section} className="flex items-center gap-3">
            <div className={cn(
              'w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0',
              isComplete ? 'bg-green-500' : isCurrent ? 'bg-blue-500' : 'bg-gray-300'
            )}>
              {isComplete ? (
                <Check className="w-4 h-4 text-white" />
              ) : isCurrent ? (
                <Loader2 className="w-4 h-4 text-white animate-spin" />
              ) : (
                <span className="text-xs text-white">{index + 1}</span>
              )}
            </div>
            <div className="flex-1">
              <div className={cn(
                'text-sm font-medium',
                isComplete ? 'text-green-700' : isCurrent ? 'text-blue-700' : 'text-gray-500'
              )}>
                {section}
              </div>
              {isCurrent && (
                <div className="text-xs text-gray-500 mt-1">Generating...</div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function ProposalPreview({ proposal }: { proposal: Proposal | null }) {
  if (!proposal || !proposal.content) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400">
        <div className="text-center">
          <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p className="text-sm">No proposal selected</p>
        </div>
      </div>
    )
  }

  const sections = [
    { key: 'executive_summary', label: 'Executive Summary' },
    { key: 'understanding_of_requirements', label: 'Understanding of Requirements' },
    { key: 'proposed_solution', label: 'Proposed Solution' },
    { key: 'scope_of_work', label: 'Scope of Work' },
    { key: 'timeline_and_milestones', label: 'Timeline and Milestones' },
    { key: 'team_and_resources', label: 'Team and Resources' },
    { key: 'technical_specifications', label: 'Technical Specifications' },
    { key: 'pricing_and_terms', label: 'Pricing and Terms' },
    { key: 'compliance_and_certifications', label: 'Compliance and Certifications' },
    { key: 'risk_management', label: 'Risk Management' },
    { key: 'quality_assurance', label: 'Quality Assurance' },
    { key: 'references_and_case_studies', label: 'References and Case Studies' },
    { key: 'terms_and_conditions', label: 'Terms and Conditions' }
  ]

  return (
    <ScrollArea className="h-full">
      <div className="p-6 space-y-6">
        <div className="border-b pb-4">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">{proposal.name}</h1>
          <div className="flex items-center gap-4 text-sm text-gray-600">
            <span className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              {proposal.lastModified.toLocaleDateString()}
            </span>
            <span className="flex items-center gap-1">
              <FileText className="w-4 h-4" />
              {proposal.content.word_count?.total || 0} words
            </span>
          </div>
        </div>

        {sections.map((section) => {
          const content = proposal.content?.proposal_content?.[section.key as keyof typeof proposal.content.proposal_content]
          if (!content) return null

          return (
            <div key={section.key} className="space-y-2">
              <h2 className="text-lg font-semibold text-gray-900">{section.label}</h2>
              <div className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                {content}
              </div>
            </div>
          )
        })}
      </div>
    </ScrollArea>
  )
}

function WorkflowStatusPanel({ orchestratorResponse }: { orchestratorResponse: OrchestratorResult | null }) {
  if (!orchestratorResponse) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400">
        <div className="text-center">
          <Brain className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p className="text-sm">Waiting to start workflow</p>
        </div>
      </div>
    )
  }

  const allSteps = [
    'requirements_extraction',
    'intelligence_gathering',
    'compliance_check',
    'drafting',
    'review',
    'complete'
  ]

  const stepLabels: Record<string, string> = {
    requirements_extraction: 'Requirements Extraction',
    intelligence_gathering: 'Category Intelligence',
    compliance_check: 'Compliance & Policy',
    drafting: 'Proposal Drafting',
    review: 'Quality Review',
    complete: 'Complete'
  }

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">Workflow Progress</h3>
        <Badge className={cn(
          'text-xs border',
          orchestratorResponse.workflow_status === 'complete'
            ? 'bg-green-100 text-green-800 border-green-300'
            : 'bg-blue-100 text-blue-800 border-blue-300'
        )}>
          {orchestratorResponse.workflow_status}
        </Badge>
      </div>

      <div className="space-y-3">
        {allSteps.map((step, index) => {
          const isComplete = orchestratorResponse.completed_steps?.includes(step)
          const isCurrent = orchestratorResponse.workflow_status === step
          const isPending = orchestratorResponse.pending_steps?.includes(step)

          return (
            <div key={step} className="flex items-center gap-3">
              <div className={cn(
                'w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0',
                isComplete ? 'bg-green-500' : isCurrent ? 'bg-blue-500' : 'bg-gray-300'
              )}>
                {isComplete ? (
                  <Check className="w-4 h-4 text-white" />
                ) : isCurrent ? (
                  <Loader2 className="w-4 h-4 text-white animate-spin" />
                ) : (
                  <span className="text-xs text-white">{index + 1}</span>
                )}
              </div>
              <div className="flex-1">
                <div className={cn(
                  'text-sm font-medium',
                  isComplete ? 'text-green-700' : isCurrent ? 'text-blue-700' : 'text-gray-500'
                )}>
                  {stepLabels[step] || step}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {orchestratorResponse.current_step && (
        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="text-xs font-semibold text-blue-900 mb-1">Current Step</div>
          <div className="text-sm text-blue-700">{orchestratorResponse.current_step}</div>
        </div>
      )}

      {orchestratorResponse.next_actions && orchestratorResponse.next_actions.length > 0 && (
        <div className="mt-4 space-y-2">
          <div className="text-xs font-semibold text-gray-700">Next Actions</div>
          {orchestratorResponse.next_actions.map((action, idx) => (
            <div key={idx} className="text-xs text-gray-600 flex items-start gap-2">
              <ChevronRight className="w-3 h-3 mt-0.5 flex-shrink-0" />
              <span>{action}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function QualityScorePanel({ qualityResponse }: { qualityResponse: ReviewQualityResult | null }) {
  if (!qualityResponse) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400">
        <div className="text-center">
          <CheckCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p className="text-sm">No quality review available</p>
        </div>
      </div>
    )
  }

  const scoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600'
    if (score >= 60) return 'text-yellow-600'
    return 'text-red-600'
  }

  const scoreBarColor = (score: number) => {
    if (score >= 80) return 'bg-green-500'
    if (score >= 60) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  return (
    <div className="p-4 space-y-4">
      <div className="text-center">
        <div className={cn('text-4xl font-bold mb-2', scoreColor(qualityResponse.quality_score?.overall_score || 0))}>
          {qualityResponse.quality_score?.overall_score || 0}%
        </div>
        <div className="text-sm text-gray-600">Overall Quality Score</div>
        <Badge className={cn(
          'mt-2 text-xs border',
          qualityResponse.approval_status === 'approved'
            ? 'bg-green-100 text-green-800 border-green-300'
            : qualityResponse.approval_status === 'rejected'
            ? 'bg-red-100 text-red-800 border-red-300'
            : 'bg-yellow-100 text-yellow-800 border-yellow-300'
        )}>
          {qualityResponse.approval_status}
        </Badge>
      </div>

      <Separator />

      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-gray-900">Score Breakdown</h4>
        {qualityResponse.quality_score?.breakdown && Object.entries(qualityResponse.quality_score.breakdown).map(([key, value]) => (
          <div key={key} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-700 capitalize">{key.replace(/_/g, ' ')}</span>
              <span className={cn('font-semibold', scoreColor(value))}>{value}%</span>
            </div>
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className={cn('h-full transition-all', scoreBarColor(value))}
                style={{ width: `${value}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {qualityResponse.improvement_suggestions && qualityResponse.improvement_suggestions.length > 0 && (
        <>
          <Separator />
          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-gray-900">Improvement Suggestions</h4>
            {qualityResponse.improvement_suggestions.map((suggestion, idx) => (
              <div key={idx} className="p-2 bg-yellow-50 border border-yellow-200 rounded text-xs">
                <div className="font-semibold text-yellow-900 mb-1">
                  {suggestion.section} - {suggestion.priority} priority
                </div>
                <div className="text-yellow-700">{suggestion.issue}</div>
                <div className="text-yellow-600 mt-1 italic">{suggestion.suggestion}</div>
              </div>
            ))}
          </div>
        </>
      )}

      {qualityResponse.completeness_check?.missing_sections && qualityResponse.completeness_check.missing_sections.length > 0 && (
        <>
          <Separator />
          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-gray-900">Missing Sections</h4>
            {qualityResponse.completeness_check.missing_sections.map((section, idx) => (
              <div key={idx} className="text-xs text-red-600 flex items-center gap-2">
                <AlertCircle className="w-3 h-3" />
                <span>{section}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

// ============================================
// MAIN COMPONENT
// ============================================

export default function Home() {
  // Panel visibility state
  const [leftPanelOpen, setLeftPanelOpen] = useState(true)
  const [rightPanelOpen, setRightPanelOpen] = useState(true)
  const [rightPanelView, setRightPanelView] = useState<'preview' | 'workflow' | 'quality'>('preview')

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'agent',
      content: 'Hello! I\'m your RFX & Proposal Agent. I can help you create professional RFP and RFQ proposals. How would you like to get started?',
      timestamp: new Date(),
      agentName: 'RFX Orchestrator'
    }
  ])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  // Proposal state
  const [proposals, setProposals] = useState<Proposal[]>([
    {
      id: '1',
      name: 'IT Infrastructure Upgrade - TechCorp',
      customer: 'TechCorp / IT Department',
      category: 'IT Services',
      value: '$250,000',
      status: 'approved',
      createdDate: new Date('2024-01-15'),
      lastModified: new Date('2024-01-20')
    },
    {
      id: '2',
      name: 'Cloud Migration Project - FinanceX',
      customer: 'FinanceX / Cloud Operations',
      category: 'Cloud Services',
      value: '$180,000',
      status: 'draft',
      createdDate: new Date('2024-01-18'),
      lastModified: new Date('2024-01-22')
    }
  ])
  const [selectedProposal, setSelectedProposal] = useState<Proposal | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  // Agent response state
  const [orchestratorResponse, setOrchestratorResponse] = useState<OrchestratorResult | null>(null)
  const [currentDraft, setCurrentDraft] = useState<DraftingResult | null>(null)
  const [currentQuality, setCurrentQuality] = useState<ReviewQualityResult | null>(null)

  // Refs
  const chatEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Quick action handlers
  const handleQuickAction = (action: string) => {
    const actionMessages: Record<string, string> = {
      'Create RFP': 'I would like to create a new Request for Proposal (RFP)',
      'Create RFQ': 'I would like to create a new Request for Quotation (RFQ)',
      'Upload Requirements': 'I will upload my RFX requirements document',
      'Use Past Proposal': 'I want to use a past proposal as a template'
    }

    const message = actionMessages[action]
    if (message) {
      handleSendMessage(message)
    }
  }

  // File upload handler
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      const newMessage: ChatMessage = {
        id: Date.now().toString(),
        role: 'user',
        content: `📎 Uploaded: ${file.name}`,
        timestamp: new Date()
      }
      setMessages(prev => [...prev, newMessage])

      // Simulate agent response to file upload
      setTimeout(() => {
        const agentMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'agent',
          content: `I've received your file "${file.name}". I'll extract the requirements and begin the proposal generation process. Please give me a moment to analyze the document.`,
          timestamp: new Date(),
          agentName: 'Requirements Extraction Agent'
        }
        setMessages(prev => [...prev, agentMessage])
      }, 1000)
    }
  }

  // Send message handler
  const handleSendMessage = async (messageText?: string) => {
    const textToSend = messageText || inputValue.trim()
    if (!textToSend) return

    // Add user message
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: textToSend,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setIsLoading(true)

    try {
      // Call RFX Orchestrator Agent
      const result = await callAIAgent(textToSend, AGENT_IDS.ORCHESTRATOR)

      if (result.success && result.response) {
        const response = result.response

        // Store orchestrator response
        if (response.result) {
          setOrchestratorResponse(response.result as OrchestratorResult)
        }

        // Add agent response message
        const agentMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'agent',
          content: response.result?.user_message || response.message || 'I have processed your request.',
          timestamp: new Date(),
          agentName: response.metadata?.agent_name || 'RFX Orchestrator Agent'
        }
        setMessages(prev => [...prev, agentMessage])

        // Show workflow status in right panel
        setRightPanelView('workflow')
        setRightPanelOpen(true)

        // If workflow requests document upload, show next actions
        if (response.result?.next_actions && response.result.next_actions.length > 0) {
          const nextActionMessage: ChatMessage = {
            id: (Date.now() + 2).toString(),
            role: 'agent',
            content: `Next steps:\n${response.result.next_actions.join('\n')}`,
            timestamp: new Date(),
            agentName: 'RFX Orchestrator Agent'
          }
          setMessages(prev => [...prev, nextActionMessage])
        }
      } else {
        // Error handling
        const errorMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'agent',
          content: result.error || 'Sorry, I encountered an error processing your request. Please try again.',
          timestamp: new Date(),
          agentName: 'System'
        }
        setMessages(prev => [...prev, errorMessage])
      }
    } catch (error) {
      console.error('Error calling agent:', error)
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'agent',
        content: 'An unexpected error occurred. Please try again.',
        timestamp: new Date(),
        agentName: 'System'
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  // Handle proposal selection
  const handleProposalSelect = (proposal: Proposal) => {
    setSelectedProposal(proposal)
    setRightPanelView('preview')
    setRightPanelOpen(true)
  }

  // Generate demo proposal
  const handleGenerateDemoProposal = async () => {
    setIsLoading(true)
    setRightPanelView('workflow')
    setRightPanelOpen(true)

    try {
      // Call drafting agent to generate demo proposal
      const result = await callAIAgent('Provide a sample response', AGENT_IDS.DRAFTING)

      if (result.success && result.response?.result) {
        const draftingResult = result.response.result as DraftingResult

        // Create new proposal
        const newProposal: Proposal = {
          id: Date.now().toString(),
          name: 'Demo Proposal - Generated',
          customer: 'Demo Client / Business Unit',
          category: 'Professional Services',
          value: '$150,000',
          status: 'draft',
          createdDate: new Date(),
          lastModified: new Date(),
          content: draftingResult,
          qualityScore: 85
        }

        setProposals(prev => [newProposal, ...prev])
        setSelectedProposal(newProposal)
        setCurrentDraft(draftingResult)
        setRightPanelView('preview')

        const successMessage: ChatMessage = {
          id: Date.now().toString(),
          role: 'agent',
          content: 'I\'ve generated a sample proposal for you. You can view it in the right panel. Feel free to ask me to make any edits or modifications!',
          timestamp: new Date(),
          agentName: 'Drafting Agent'
        }
        setMessages(prev => [...prev, successMessage])
      }
    } catch (error) {
      console.error('Error generating demo proposal:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // Filter proposals
  const filteredProposals = proposals.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.category.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="h-screen flex bg-gray-50 overflow-hidden">
      {/* ============================================ */}
      {/* LEFT PANEL - Navigation & Proposal History */}
      {/* ============================================ */}
      {leftPanelOpen && (
        <div className="w-[280px] bg-white border-r border-gray-200 flex flex-col">
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-lg font-bold text-[#1E3A5F]">RFX & Proposals</h1>
              <button
                onClick={() => setLeftPanelOpen(false)}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <ChevronLeft className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search proposals..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 text-sm"
              />
            </div>
          </div>

          <Tabs defaultValue="proposals" className="flex-1 flex flex-col">
            <TabsList className="w-full grid grid-cols-2 mx-4 my-2" style={{ width: 'calc(100% - 2rem)' }}>
              <TabsTrigger value="chat">Chat History</TabsTrigger>
              <TabsTrigger value="proposals">Proposals</TabsTrigger>
            </TabsList>

            <TabsContent value="chat" className="flex-1 overflow-hidden m-0">
              <ScrollArea className="h-full px-4">
                <div className="space-y-2 py-2">
                  <div className="p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100">
                    <div className="text-sm font-medium text-gray-900">IT Infrastructure RFP</div>
                    <div className="text-xs text-gray-500 mt-1">2 hours ago</div>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100">
                    <div className="text-sm font-medium text-gray-900">Cloud Migration RFQ</div>
                    <div className="text-xs text-gray-500 mt-1">Yesterday</div>
                  </div>
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="proposals" className="flex-1 overflow-hidden m-0">
              <ScrollArea className="h-full px-4">
                <div className="space-y-3 py-2">
                  {filteredProposals.map(proposal => (
                    <ProposalCard
                      key={proposal.id}
                      proposal={proposal}
                      onClick={() => handleProposalSelect(proposal)}
                    />
                  ))}
                  {filteredProposals.length === 0 && (
                    <div className="text-center py-8 text-gray-400">
                      <FileText className="w-12 h-12 mx-auto mb-2" />
                      <p className="text-sm">No proposals found</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>

          <div className="p-4 border-t border-gray-200">
            <Button
              onClick={handleGenerateDemoProposal}
              className="w-full bg-[#1E3A5F] hover:bg-[#2d5a8f]"
              disabled={isLoading}
            >
              <Plus className="w-4 h-4 mr-2" />
              Generate Demo Proposal
            </Button>
          </div>
        </div>
      )}

      {/* Left panel toggle button (when closed) */}
      {!leftPanelOpen && (
        <button
          onClick={() => setLeftPanelOpen(true)}
          className="absolute left-0 top-4 z-10 p-2 bg-white border border-gray-200 rounded-r-lg shadow-md hover:bg-gray-50"
        >
          <ChevronRight className="w-5 h-5 text-gray-600" />
        </button>
      )}

      {/* ============================================ */}
      {/* CENTER PANEL - Chat Interface */}
      {/* ============================================ */}
      <div className="flex-1 flex flex-col bg-white">
        {/* Header */}
        <div className="h-16 border-b border-gray-200 flex items-center px-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-semibold text-gray-900">RFX Orchestrator Agent</h2>
              <div className="text-xs text-gray-500">Online and ready to help</div>
            </div>
          </div>
        </div>

        {/* Quick Action Chips */}
        <div className="p-4 border-b border-gray-100 flex gap-2 flex-wrap">
          <QuickActionChip icon={FileText} label="Create RFP" onClick={() => handleQuickAction('Create RFP')} />
          <QuickActionChip icon={FileText} label="Create RFQ" onClick={() => handleQuickAction('Create RFQ')} />
          <QuickActionChip icon={Upload} label="Upload Requirements" onClick={() => fileInputRef.current?.click()} />
          <QuickActionChip icon={Copy} label="Use Past Proposal" onClick={() => handleQuickAction('Use Past Proposal')} />
        </div>

        {/* Chat Messages */}
        <ScrollArea className="flex-1 p-6">
          <div className="max-w-4xl mx-auto">
            {messages.map(message => (
              <ChatBubble
                key={message.id}
                message={message}
                isUser={message.role === 'user'}
              />
            ))}
            {isLoading && (
              <div className="flex gap-3 mb-4">
                <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <div className="bg-gray-100 rounded-lg px-4 py-3">
                  <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="p-4 border-t border-gray-200">
          <div className="max-w-4xl mx-auto flex gap-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".pdf,.docx,.xlsx,.txt"
              className="hidden"
            />
            <Button
              variant="outline"
              size="icon"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
            >
              <Paperclip className="w-5 h-5" />
            </Button>
            <Input
              placeholder="Type your message or request..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleSendMessage()
                }
              }}
              disabled={isLoading}
              className="flex-1"
            />
            <Button
              onClick={() => handleSendMessage()}
              disabled={isLoading || !inputValue.trim()}
              className="bg-[#1E3A5F] hover:bg-[#2d5a8f]"
            >
              <Send className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>

      {/* ============================================ */}
      {/* RIGHT PANEL - Document Preview & Status */}
      {/* ============================================ */}
      {rightPanelOpen && (
        <div className="w-[400px] bg-white border-l border-gray-200 flex flex-col">
          <div className="h-16 border-b border-gray-200 flex items-center justify-between px-4">
            <Tabs value={rightPanelView} onValueChange={(v) => setRightPanelView(v as any)} className="flex-1">
              <TabsList className="grid grid-cols-3 w-full">
                <TabsTrigger value="preview" className="text-xs">Preview</TabsTrigger>
                <TabsTrigger value="workflow" className="text-xs">Workflow</TabsTrigger>
                <TabsTrigger value="quality" className="text-xs">Quality</TabsTrigger>
              </TabsList>
            </Tabs>
            <button
              onClick={() => setRightPanelOpen(false)}
              className="ml-2 p-1 hover:bg-gray-100 rounded"
            >
              <ChevronRight className="w-5 h-5 text-gray-600" />
            </button>
          </div>

          <div className="flex-1 overflow-hidden">
            {rightPanelView === 'preview' && <ProposalPreview proposal={selectedProposal} />}
            {rightPanelView === 'workflow' && <WorkflowStatusPanel orchestratorResponse={orchestratorResponse} />}
            {rightPanelView === 'quality' && <QualityScorePanel qualityResponse={currentQuality} />}
          </div>

          {/* Action Buttons */}
          {selectedProposal && rightPanelView === 'preview' && (
            <div className="p-4 border-t border-gray-200 space-y-2">
              <Button className="w-full bg-[#1E3A5F] hover:bg-[#2d5a8f]">
                <Edit className="w-4 h-4 mr-2" />
                Request Edits
              </Button>
              <Button variant="outline" className="w-full">
                <Check className="w-4 h-4 mr-2" />
                Approve Proposal
              </Button>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1">
                  <Download className="w-4 h-4 mr-2" />
                  Export
                </Button>
                <Button variant="outline" className="flex-1">
                  <Eye className="w-4 h-4 mr-2" />
                  Preview
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Right panel toggle button (when closed) */}
      {!rightPanelOpen && (
        <button
          onClick={() => setRightPanelOpen(true)}
          className="absolute right-0 top-4 z-10 p-2 bg-white border border-gray-200 rounded-l-lg shadow-md hover:bg-gray-50"
        >
          <ChevronLeft className="w-5 h-5 text-gray-600" />
        </button>
      )}
    </div>
  )
}
