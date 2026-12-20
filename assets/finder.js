// These three questions share the existing, source-backed recommendation evidence
export const finderSteps = [
  {key:'purpose', label:'사용 목적', title:'어떤 목적으로 인솔을 찾으시나요?', options:[['daily','일상과 출퇴근'],['sport','걷기와 운동'],['work','작업화와 장화'],['cold','추운 날의 보온'],['any','아직 정하지 않았어요']]},
  {key:'shoe', label:'신발 종류', title:'어떤 신발에 사용하시나요?', options:[['sneakers','운동화'],['boots','장화'],['work','작업화'],['dress','구두'],['pumps','펌프스'],['any','아직 정하지 않았어요']]},
  {key:'feature', label:'중요 기능', title:'가장 중요하게 생각하는 기능은 무엇인가요?', options:[['soft','푹신한 쿠션감'],['rebound','탄성 있는 쿠션감'],['moisture','습기 관리와 통기성'],['odor','냄새 관리'],['arch','발바닥 아치 지지'],['any','특별한 조건은 없어요']]}
];

export function recommendationAnswers(answers) {
  const {purpose, shoe, feature} = answers;
  return {purpose, shoe, ...(['soft','rebound'].includes(feature) ? {cushion:feature} : {concern:feature})};
}

// One accepted activation per rendered question, including reselecting an answer
export function createFinderState(initialPurpose, schedule = fn => setTimeout(fn, 200)) {
  const answers = {};
  let step = 0, busy = false;
  if (finderSteps[0].options.some(([value]) => value === initialPurpose)) {
    answers.purpose = initialPurpose;
    step = 1;
  }
  return {
    get step(){return step;},
    get answers(){return {...answers};},
    get busy(){return busy;},
    choose(value, selected, advanced) {
      const question = finderSteps[step];
      if (busy || !question?.options.some(([option]) => option === value)) return false;
      busy = true;
      answers[question.key] = value;
      selected();
      schedule(() => { step++; busy = false; advanced(); });
      return true;
    },
    edit(index) {
      if (busy || !Number.isInteger(index) || index < 0 || index >= finderSteps.length || index > step) return false;
      step = index;
      return true;
    },
    back() {return this.edit(step - 1);}
  };
}
