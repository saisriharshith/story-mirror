export const mockFeedback = {
  overall_impression:
    'The story feels emotional and reflective, but the middle section slows down. The imagery is evocative, especially the rain metaphor, though some transitions feel abrupt.',
  reader_profile: 'general_reader',
  confusing_sections: [
    {
      text: 'She looked at the door and remembered everything.',
      reason: 'The line is vague — what exactly does "everything" refer to? A brief contextual anchor would help.',
      confidence: 0.78,
    },
  ],
  slow_sections: [
    {
      paragraph: 3,
      reason:
        'This paragraph lingers on description without advancing emotion or plot. Consider trimming or weaving in character reaction.',
      confidence: 0.72,
    },
  ],
  emotional_peaks: [
    {
      paragraph: 5,
      emotion: 'sadness',
      reason: 'The character finally admits what they lost. This moment lands well because it is earned through prior restraint.',
      confidence: 0.84,
    },
  ],
  repetitive_lines: [
    {
      text: 'She waited and waited.',
      reason: 'The concept of waiting appears three times in adjacent paragraphs. Variation would reduce fatigue.',
      confidence: 0.69,
    },
  ],
  strong_lines: [
    {
      text: 'The rain sounded like old memories returning.',
      reason: 'Vivid synesthetic image that ties emotion to setting. Exemplary showing-over-telling.',
      confidence: 0.91,
    },
  ],
  suggested_fixes: [
    {
      original: 'She felt something, somehow, somewhere.',
      suggestion:
        'She felt a tightness in her chest, like the room had become smaller.',
      reason: 'Grounds abstract sensation in a concrete physical detail, making the emotion tangible.',
      confidence: 0.88,
    },
  ],
  summary:
    'The story has a strong emotional core, but needs clearer transitions and tighter pacing in the middle. The opening and closing paragraphs are the strongest.',
  confidence_overall: 0.81,
}
