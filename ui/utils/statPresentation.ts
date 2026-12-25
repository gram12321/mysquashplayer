// Presentation bands use the game's 0â€“1 scale; 1 belongs to the top band.
const statColors = [
  '#ff8fa3', '#ff9391', '#ff9d80', '#ffad79', '#ffc276',
  '#ead773', '#cddd75', '#a8dd79', '#7edc8e', '#65dda9',
];

const conditionLabels = {
  energy: ['Exhausted', 'Drained', 'Very tired', 'Tired', 'Low energy', 'Rested', 'Energized', 'Fresh', 'Very fresh', 'Fully energized'],
  form: ['Deep slump', 'Poor form', 'Struggling', 'Below average', 'Steady', 'Promising', 'Good form', 'Strong form', 'Excellent form', 'Peak form'],
  matchForm: ['Out of Shape', 'Rusty', 'Warming Up', 'Getting There', 'Match Ready', 'In Form', 'Consistent Performer', 'Top Form', 'Peaking', 'Unstoppable'],
  morale: ['Desolate', 'Crushed', 'Disheartened', 'Discouraged', 'Uncertain', 'Neutral', 'Optimistic', 'Confident', 'Inspired', 'Ecstatic'],
} as const;

function band(value: number): number {
  return Math.max(0, Math.min(9, Math.floor(value * 10)));
}

export function statColor(value: number): string {
  return statColors[band(value)];
}

export function conditionLabel(condition: keyof typeof conditionLabels, value: number): string {
  return conditionLabels[condition][band(value)];
}
