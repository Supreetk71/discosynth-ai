export type PageId =
  | 'overview'
  | 'workspace'
  | 'generator'
  | 'explorer'
  | 'classifier'
  | 'analytics'
  | 'evaluation'
  | 'visual-studio'
  | 'api-console'
  | 'documentation'
  | 'learn'
  | 'presentation'
  | 'about';

export type DocSectionId =
  | 'introduction'
  | 'problem-statement'
  | 'aim-objectives'
  | 'background-study'
  | 'proposed-system'
  | 'requirements-analysis'
  | 'system-architecture'
  | 'dataset-design'
  | 'methodology'
  | 'algorithms'
  | 'flowcharts'
  | 'implementation'
  | 'dataset-generation'
  | 'classification'
  | 'model-evaluation'
  | 'results-discussion'
  | 'testing'
  | 'security-ethics'
  | 'limitations'
  | 'future-enhancements'
  | 'conclusion'
  | 'references'
  | 'appendix';

export const DOC_SECTIONS: { id: DocSectionId; chapter: string; title: string }[] = [
  { id: 'introduction', chapter: '01', title: 'Introduction' },
  { id: 'problem-statement', chapter: '02', title: 'Problem Statement' },
  { id: 'aim-objectives', chapter: '02', title: 'Aim and Objectives' },
  { id: 'background-study', chapter: '03', title: 'Background Study' },
  { id: 'proposed-system', chapter: '04', title: 'Proposed System' },
  { id: 'requirements-analysis', chapter: '05', title: 'Requirements Analysis' },
  { id: 'system-architecture', chapter: '06', title: 'System Architecture' },
  { id: 'dataset-design', chapter: '07', title: 'Dataset Design' },
  { id: 'methodology', chapter: '08', title: 'Methodology' },
  { id: 'algorithms', chapter: '09', title: 'Algorithms' },
  { id: 'flowcharts', chapter: '09', title: 'Flowcharts' },
  { id: 'implementation', chapter: '10', title: 'Implementation' },
  { id: 'dataset-generation', chapter: '11', title: 'Dataset Generation' },
  { id: 'classification', chapter: '12', title: 'Classification' },
  { id: 'model-evaluation', chapter: '12', title: 'Model Evaluation' },
  { id: 'results-discussion', chapter: '13', title: 'Results and Discussion' },
  { id: 'testing', chapter: '14', title: 'Testing' },
  { id: 'security-ethics', chapter: '15', title: 'Security and Ethics' },
  { id: 'limitations', chapter: '15', title: 'Limitations' },
  { id: 'future-enhancements', chapter: '16', title: 'Future Enhancements' },
  { id: 'conclusion', chapter: '16', title: 'Conclusion' },
  { id: 'references', chapter: 'Ref', title: 'References' },
  { id: 'appendix', chapter: 'App', title: 'Appendix' },
];
