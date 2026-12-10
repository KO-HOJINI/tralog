// checkScheduleAccess.js - 일정 권한 확인 미들웨어
// 라우터에서 checkScheduleAccess(["owner", "edit"]) 처럼 허용할 역할을 넘겨 사용

const asyncHandler = require("express-async-handler");
const Schedule = require("../models/scheduleModel");
const httpError = require("../utils/httpError");

// 로그인한 사람이 이 일정에서 어떤 역할인지: owner | edit | read | admin | null
// ※ AI 도움 - 주인, 일행, 관리자 순서로 역할을 판단하는 구조, String()으로 id 비교
//   이유: 계획서 권한표를 코드로 옮기려 했는데, 일행 배열에서 내 역할을 찾는 방법이 막혀 도움받음
const getRole = (schedule, user) => {
  if (String(schedule.owner) === String(user.id)) return "owner";
  const companion = schedule.companions.find((c) => String(c.user) === String(user.id));
  if (companion) return companion.role;
  if (user.role === "admin") return "admin";
  return null;
};

// 권한 판단은 이 미들웨어 한 곳에서 (계획서 권한표)
// ※ AI 도움 - 허용 역할을 받아 미들웨어를 만들어 돌려주는 함수 형태
//   이유: 라우터마다 권한 검사를 복사하지 않고 한 곳에서 하고 싶었는데, 강의의 checkLogin처럼 고정된 미들웨어만 배워서 도움받음
// allowed: 허용할 역할 목록, 예) ["owner", "edit"]
// Model: 장소, 가계부처럼 :id가 일정이 아닌 경우 그 모델. 문서를 찾아 문서의 schedule로 권한을 확인
const checkScheduleAccess = (allowed, Model) =>
  asyncHandler(async (req, res, next) => {
    let scheduleId = req.params.id;

    if (Model) {
      const doc = await Model.findById(req.params.id);
      if (!doc) {
        throw httpError(404, "대상을 찾을 수 없습니다.");
      }
      req.doc = doc;
      scheduleId = doc.schedule;
    }

    const schedule = await Schedule.findById(scheduleId);
    if (!schedule) {
      throw httpError(404, "일정을 찾을 수 없습니다.");
    }

    const role = getRole(schedule, req.user);
    if (!allowed.includes(role)) {
      throw httpError(403, "이 일정에 대한 권한이 없습니다.");
    }

    req.schedule = schedule;
    req.scheduleRole = role;
    next();
  });

module.exports = { checkScheduleAccess, getRole };
