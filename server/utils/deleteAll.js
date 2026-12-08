// deleteAll.js - 조건에 맞는 문서 여러 개 삭제
// 조건에 맞는 문서를 모두 지움 (강의에서 배운 find + findByIdAndDelete 조합)
// MongoDB에는 연쇄 삭제가 없어서 일정, 회원을 지울 때 하위 문서를 이 함수로 정리
// ※ AI 도움 - 연쇄 삭제를 위한 함수로 분리
//   이유: 같은 삭제 반복문이 여러 컨트롤러에 생겨 한 곳으로 모으고 싶었는데, 모델을 인자로 넘기는 방법을 몰라 도움받음
const deleteAll = async (Model, filter) => {
  const docs = await Model.find(filter);
  for (const doc of docs) {
    await Model.findByIdAndDelete(doc._id);
  }
};

module.exports = deleteAll;
