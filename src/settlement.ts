import type { InvestigationState, SceneConfig } from "./types";

export type CulpritRole = "killer" | "assistant";

export type AnonymousSubject = {
  id: string;
  dossierCode: string;
  hotelRecord: string;
  cameraRecord: string;
  statement: string;
  suspiciousNotes: string[];
  roundIntel: string[];
  watchIntel: string[];
  trueIdentity?: {
    name: string;
    age: number;
    gender: "女";
    role: CulpritRole;
    reveal: string;
  };
};

export type EvidenceStrength = {
  killerHits: string[];
  assistantHits: string[];
  killerSufficient: boolean;
  assistantSufficient: boolean;
  sufficient: boolean;
  score: number;
  required: number;
};

export type AccusationSelection = {
  killerId?: string;
  assistantId?: string;
};

export type AccusationResult = {
  title: string;
  body: string;
  success: boolean;
  revealIdentities: boolean;
};

export type WatchSelections = Record<number, string[]>;

const killerEvidencePointIds = [
  "head-wound-detail",
  "hidden-weapon",
  "weapon-match",
  "neck-pressure",
  "towel-fiber",
  "neck-knot-direction",
  "rope-groove",
  "rope-knot-detail",
  "second-footprint",
  "drag-stop-mark"
];
const killerEvidenceQuizIds = ["blood-origin", "neck-pressure-cause", "hanging-timing", "two-person-hoist"];
const assistantEvidencePointIds = [
  "fingerprint-contrast",
  "bathroom-door",
  "card-reader",
  "pocket-knife-trace",
  "drain-filter",
  "bleach-bucket",
  "cloth-cart",
  "folded-shirt-edge",
  "pocket-token",
  "display-angle",
  "rope-fiber-match"
];
const assistantEvidenceQuizIds = ["skin-puncture-cause", "diluted-blood-origin", "clothing-staging"];

export const killerSubjectId = "subject-h";
export const assistantSubjectId = "subject-c";

export const subjects: AnonymousSubject[] = [
  {
    id: "subject-a",
    dossierCode: "对象 A",
    hotelRecord: "22:10 进入酒店，23:42 有一次服务呼叫记录，地址曾被临时改到 0107 相邻房间。",
    cameraRecord: "23:58 出现在电梯厅，手持外卖袋；袋子在后续画面里没有再出现。",
    statement: "我一直在等东西送上来，袋子后来丢在电梯口垃圾桶了。",
    suspiciousNotes: ["案发窗口接近现场", "外卖袋去向不明", "地址改动可疑"],
    roundIntel: ["平台记录能对上 23:58 的外卖镜头，但修改地址的人暂时无法确认。", "外卖袋外侧检出微量清洁剂气味，也可能来自电梯间垃圾桶。", "衣物纤维与死者指甲残留不匹配，暴力接触可能下降。"],
    watchIntel: ["店员补充：对象 A 案发时段确实在等外卖，前台有两次通话记录可互证。", "二次调取电梯镜头显示，对象 A 没有进入消防通道，但外卖袋被谁拿走仍未完全确认。"]
  },
  {
    id: "subject-b",
    dossierCode: "对象 B",
    hotelRecord: "22:00-06:00 在一层工作区活动，持有门禁与部分日志查询权限。",
    cameraRecord: "00:11 短暂离开固定位置，00:18 返回；离岗期间监控角度只能拍到背影。",
    statement: "我只是去拿东西，没有上客房层，系统记录我也没碰。",
    suspiciousNotes: ["可接触门禁系统", "离岗时间接近案后处理", "证言过于笼统"],
    roundIntel: ["后勤门禁记录能对上 00:12 的开门时间，但使用者身份要二次核验。", "电梯记录没有其进入 10 层，消防楼梯记录存在短暂空白。", "权限卡没有 0107 异常刷卡记录，但查询过 10 层公共画面。"],
    watchIntel: ["值班同事作证：对象 B 离开固定位置时去了一层仓储间，未使用上行电梯。", "后台日志显示对象 B 的账号没有改动 10 层监控文件，但曾查看相关时间段。"]
  },
  {
    id: assistantSubjectId,
    dossierCode: "对象 C",
    hotelRecord: "23:16 出现在大堂咖啡区，00:02 通过后勤通道短暂停留。",
    cameraRecord: "00:06 在清洁间附近出现，手中有折叠纸袋，离开时没有走正门。",
    statement: "我没有进过 10 层，只是等人时走错了方向。",
    suspiciousNotes: ["证言与后勤通道记录冲突", "具备清理和误导现场的可能"],
    roundIntel: ["清洁间门禁被临时借用，登记人并非对象 C。", "纸袋内侧检出清洁剂残留，与门把擦拭痕迹相近。", "对象 C 没有直接动手证据，但与擦拭指纹、误导离店路线和二次处理现场高度相关。"],
    watchIntel: ["重点观察后，后勤通道盲区前后的脚步方向能与对象 C 的路线接上。", "新增证言称对象 C 曾询问清洁间位置，这条说法可能是精心包装过的误导。"],
    trueIdentity: {
      name: "凌奇",
      age: 26,
      gender: "女",
      role: "assistant",
      reveal: "普通职员。对世界各地连环谋杀故事异常感兴趣，熟悉作案工具、清理方法和误导警方的理论。她没有直接杀人，但在撞见案发后兴奋地协助清理现场。"
    }
  },
  {
    id: "subject-d",
    dossierCode: "对象 D",
    hotelRecord: "23:05 到访 10 层，登记事由为会面，离开登记比监控画面晚 4 分钟。",
    cameraRecord: "23:31 离开 10 层，随后进入大堂公共区域；离开前曾回头看向 0107。",
    statement: "我离开时房间里的人还活着，我们只是吵了几句。",
    suspiciousNotes: ["与死者存在争执", "离开时间有轻微矛盾", "是最后几名明确接触者之一"],
    roundIntel: ["公共区域消费记录显示其 23:36 已离开客房层，但不能解释登记延迟。", "随身包外侧有金属粉末，来源可能是工作工具也可能与门锁有关。", "鞋底灰尘与房内拖拽痕不一致，直接拖拽可能下降。"],
    watchIntel: ["咖啡店员补充：对象 D 在案发核心窗口与人争吵，但地点不在 10 层。", "手机定位与公共区域 Wi-Fi 记录吻合，可为对象 D 部分作证，但登记延迟仍需解释。"]
  },
  {
    id: "subject-e",
    dossierCode: "对象 E",
    hotelRecord: "23:20 后进入 10 层清洁间，清洁车曾在 0107 附近停留超过常规时间。",
    cameraRecord: "23:49 推车经过 0107 门口，00:01 清洁车位置发生过一次异常移动。",
    statement: "我听到响声，但以为是客人在摔东西，没有靠近门口。",
    suspiciousNotes: ["接近现场", "可解释清理痕迹", "清洁车停留异常"],
    roundIntel: ["清洁车轮印解释了走廊地毯旧痕，也可能遮盖新痕。", "手套没有死者血迹反应，但清洁剂残留过高。", "清洁间记录显示其 23:52 后整理布草，时间线仍有 9 分钟空白。"],
    watchIntel: ["领班补充：对象 E 的清洁车在 23:55 被别人短暂挪动过。", "布草间盘点能对上对象 E 的工作量，直接涉案可能下降，但清洁车异常仍像被利用。"]
  },
  {
    id: "subject-f",
    dossierCode: "对象 F",
    hotelRecord: "22:30 入住相邻区域，案发前后连续两次投诉噪音。",
    cameraRecord: "23:55 在门口探头查看，随后返回；门口停留时间比本人说法更长。",
    statement: "我听见一声闷响，但没有看清人，也不想惹麻烦。",
    suspiciousNotes: ["掌握关键声音", "门口停留时间异常", "证言有保留"],
    roundIntel: ["投诉电话时间与第一声闷响接近，可能是目击窗口也可能是参与窗口。", "房门链在监控里始终挂着，但门缝宽度足够观察走廊。", "其证言帮助确定钝击发生窗口，却回避了随后快步声的方向。"],
    watchIntel: ["二次询问中，对象 F 能复述闷响后紧接着的快步声，时间线更清楚。", "相邻房间电子门链记录完整，支持对象 F 没有离房，但她可能看见了更多内容。"]
  },
  {
    id: "subject-g",
    dossierCode: "对象 G",
    hotelRecord: "当晚负责公共区域巡查，能够接触报警前后的监控室。",
    cameraRecord: "00:05 进入监控室，查看过 10 层画面；其中一段回放被暂停过。",
    statement: "报警后我才调监控，之前没有上楼，也没动过原始文件。",
    suspiciousNotes: ["可接触监控", "回放操作异常", "能影响外围判断"],
    roundIntel: ["巡逻打点记录完整，但打点点位不覆盖消防通道入口。", "查看监控发生在报警之后，暂停回放的原因还不清楚。", "门禁没有显示其进入客房层，但监控室权限足以接触关键片段。"],
    watchIntel: ["监控室键盘记录显示对象 G 的操作发生在报警后，没有提前删除片段。", "夜班巡逻路线被两处摄像头互相印证，但对象 G 仍可能误导初期判断。"]
  },
  {
    id: killerSubjectId,
    dossierCode: "对象 H",
    hotelRecord: "23:37 从消防通道进入 10 层，00:03 离开时右手按住袖口。",
    cameraRecord: "23:43-00:04 多次出入 0107 门前盲区，最后一次离开步态明显加快。",
    statement: "我只是路过消防通道，没有碰过那扇门。",
    suspiciousNotes: ["证言与监控矛盾", "接近动手窗口", "有仓促离场迹象"],
    roundIntel: ["对象 H 的离开时间与门锁日志空窗接近。", "右袖缺一枚扣，颜色与死者指甲纤维接近。", "床底凶器上的织物纤维与对象 H 袖口材质相近，且手背擦伤解释不清。"],
    watchIntel: ["重点观察后，路人证言补上对象 H 离开消防通道时手背有新鲜擦伤。", "对象 H 后续更换外套的画面被拍到，但她声称只是衣服被咖啡弄脏。"],
    trueIdentity: {
      name: "许晓树",
      age: 19,
      gender: "女",
      role: "killer",
      reveal: "年轻的连环杀手。案发时实际动手杀人，原本想处理撞见现场的凌奇，却被凌奇异常兴奋的作案理论吸引，最终与其形成共犯关系。"
    }
  },
  {
    id: "subject-i",
    dossierCode: "对象 I",
    hotelRecord: "23:00-00:30 长时间停留在公共表演区域，中途有 6 分钟被人群遮挡。",
    cameraRecord: "多段公共录像拍到其在场，但遮挡段与消防通道盲区部分重合。",
    statement: "我整晚都在固定位置，没有上楼，很多人可以证明。",
    suspiciousNotes: ["不在场证明看似强", "存在人群遮挡", "过度强调证人"],
    roundIntel: ["公共录像大体连续，但 23:48-23:54 人群遮挡严重。", "多人视频可互相印证其大部分时间在场，却不能覆盖全部分钟。", "与死者没有通讯记录，动机链较弱。"],
    watchIntel: ["舞台录像和观众自拍视频互相印证，对象 I 在核心击打窗口没有离开公共区域。", "其手机蓝牙记录连续连接公共区域音响设备，不在场证明逐渐增强。"]
  },
  {
    id: "subject-j",
    dossierCode: "对象 J",
    hotelRecord: "00:09 接到酒店外部订单，在入口等待 6 分钟；下单号码与死者手机有关。",
    cameraRecord: "00:14 离开，后排无人，但车辆曾短暂停在监控边缘。",
    statement: "订单取消了，我没进酒店，也不知道是谁叫的车。",
    suspiciousNotes: ["可能参与制造离店假象", "订单来源异常", "车辆停靠位置暧昧"],
    roundIntel: ["停车区监控显示其大部分时间留在车内，但监控边缘有 38 秒盲区。", "订单取消来自死者手机，但时间在案发后，可能是有人制造离场噪音。", "车窗反光里有模糊人影，暂时无法确认是否为乘客。"],
    watchIntel: ["平台客服确认订单是临时下单又取消，对象 J 可能只是被借来制造时间噪音。", "车内行车记录仪没有录到第二人上车，但订单来源仍指向案后操控。"]
  },
  {
    id: "subject-k",
    dossierCode: "对象 K",
    hotelRecord: "23:28 进入酒店侧门，00:06 从员工通道附近离开，登记信息有一处涂改。",
    cameraRecord: "侧门画面只拍到背影，手里拿着细长硬盒，无法确认内容。",
    statement: "我来找一个朋友，但没找到人，很快就走了。",
    suspiciousNotes: ["登记信息涂改", "携带硬盒", "侧门动线暧昧"],
    roundIntel: ["硬盒尺寸可以容纳工具，也可能只是乐器配件。", "侧门门禁与其离开时间基本吻合，但中间有 12 分钟空白。", "未发现与死者直接通讯记录。"],
    watchIntel: ["秘密跟踪回传：对象 K 的硬盒后来在公共寄存处登记，内容为摄影器材。", "补充证据显示对象 K 与酒店另一名住客会面，和 0107 关系较弱。"]
  },
  {
    id: "subject-l",
    dossierCode: "对象 L",
    hotelRecord: "00:02 在地下停车层出现，曾靠近酒店货梯区域。",
    cameraRecord: "货梯外摄像头拍到其短暂停顿，随后绕向东侧出口。",
    statement: "我走错了出口，只是在找车。",
    suspiciousNotes: ["接近货梯", "路线绕行", "说法可疑但无法证伪"],
    roundIntel: ["停车缴费记录显示对象 L 的车辆确在地下层。", "货梯门禁没有其刷卡记录，但门曾被内部开启。", "鞋底泥点与酒店后巷土样有部分相似。"],
    watchIntel: ["秘密调查显示对象 L 的车辆行车记录有断点，断点位置靠近下一案方向。", "路口监控补帧后显示对象 L 在核心时间段没有回到 10 层。"]
  },
  {
    id: "subject-m",
    dossierCode: "对象 M",
    hotelRecord: "第二案后补入名单：曾在两处案发地附近使用同一张临时访客码。",
    cameraRecord: "画面中多次避开正脸，停留位置接近消防门和清洁间。",
    statement: "访客码是别人转给我的，我不知道会出问题。",
    suspiciousNotes: ["跨案出现", "避开正脸", "接近后勤区域"],
    roundIntel: ["访客码来源被多次转发，链条被人为打散。", "其路线与两案外围有重叠，但没有直接进入核心现场的画面。", "手机在关键时段出现短暂关机。"],
    watchIntel: ["秘密跟踪发现对象 M 与对象 L 有短暂接触，但内容听不清。", "通信记录显示对象 M 更像中间人，直接暴力行为证据不足。"]
  }
];

export function getWatchedIntel(subject: AnonymousSubject, selections: WatchSelections, currentRound: number): string[] {
  const revealed: string[] = [];
  for (let sourceRound = 1; sourceRound < currentRound; sourceRound += 1) {
    if (selections[sourceRound]?.includes(subject.id)) {
      const intel = subject.watchIntel[sourceRound - 1];
      if (intel) revealed.push(intel);
    }
  }
  return revealed;
}

export function getEvidenceStrength(state: InvestigationState): EvidenceStrength {
  const searched = new Set(state.searchedPointIds);
  const solved = new Set(state.solvedQuizIds);
  const killerPointHits = killerEvidencePointIds.filter((id) => searched.has(id));
  const killerQuizHits = killerEvidenceQuizIds.filter((id) => solved.has(id));
  const assistantPointHits = assistantEvidencePointIds.filter((id) => searched.has(id));
  const assistantQuizHits = assistantEvidenceQuizIds.filter((id) => solved.has(id));
  const killerHits = [...killerPointHits, ...killerQuizHits];
  const assistantHits = [...assistantPointHits, ...assistantQuizHits];

  return {
    killerHits,
    assistantHits,
    killerSufficient: killerPointHits.length >= 3 && killerQuizHits.length >= 1,
    assistantSufficient: assistantPointHits.length >= 3 || (assistantPointHits.length >= 2 && assistantQuizHits.length >= 1),
    sufficient: killerPointHits.length >= 3 && killerQuizHits.length >= 1 && (assistantPointHits.length >= 3 || (assistantPointHits.length >= 2 && assistantQuizHits.length >= 1)),
    score: killerHits.length + assistantHits.length,
    required: 8
  };
}

export function buildCaseReview(scene: SceneConfig, state: InvestigationState): string[] {
  const searched = new Set(state.searchedPointIds);
  const solved = new Set(state.solvedQuizIds);
  const review = [
    `梁安封存现场时，已形成 ${state.events.filter((event) => event.outcome !== "junk" && event.outcome !== "blocked").length} 条有效记录，侦破进度停在 ${state.progress}%。`,
    searched.has("broken-lock") ? "门锁损伤从走廊侧向内推进，进入方式明显被人为处理过。" : "门锁状态还没有被完整确认，进入方式仍然存在疑点。",
    searched.has("fingerprint-contrast") ? "门把手上有死者与陌生指纹，陌生指纹被擦拭过，提示有人在案后清理或误导。" : "门把手指纹尚未完成比对，无法确认是否存在案后清理者。"
  ];

  if (solved.has("blood-origin")) review.push("胸前喷溅和剐蹭指向近距离钝击：现场存在直接暴力行为，带血钝器可能曾擦过衣物。 ");
  if (solved.has("skin-puncture-cause")) review.push("衣下细小伤口说明案发过程可能有二次确认伤，直接暴力行为与案后处理行为需要分开判断。 ");
  if (searched.has("hidden-weapon")) review.push("床底金属摆件被仓促藏匿，说明凶器处理不是预先完成，而是在现场临时调整。 ");
  if (searched.has("weapon-match")) review.push("凶器边缘、头部伤口和胸前剐蹭宽度互相吻合，动手链条开始闭合。 ");

  review.push("初步侧写：案件至少存在两类行为，一类是近距离暴力伤害，另一类是清理、擦拭、误导离场路线。梁安需要同时圈定两名犯案对象。 ");
  return review;
}

export function getLabFindings(state: InvestigationState): string[] {
  const searched = new Set(state.searchedPointIds);
  const solved = new Set(state.solvedQuizIds);
  const findings = [
    "门把残留：死者指纹与一组被擦拭过的陌生指纹重叠，陌生指纹边缘不完整。",
    "监控整理：案发窗口集中在 23:43-00:04，10 层消防通道和后勤通道都出现短暂盲区。"
  ];

  if (solved.has("blood-origin")) findings.push("血迹形态：胸前血点符合钝器击伤后的短促喷溅，横向剐蹭处检出金属微粒。 ");
  if (searched.has("hidden-weapon")) findings.push("床底金属摆件：边缘血迹与死者匹配，凹陷处有深色织物纤维。 ");
  if (searched.has("victim-hand")) findings.push("指甲纤维：死者指甲缝中的深色合成纤维，可与对象 H 的袖口材料比对。 ");
  if (searched.has("bathroom-door")) findings.push("浴室门把：清洁剂残留浓度异常，像是案后快速擦拭留下。 ");
  if (solved.has("skin-puncture-cause")) findings.push("衣下伤口：细刃造成的次要刺伤存在生前出血反应，但不是主要死因。 ");
  return findings;
}

export function accuseSubjects(selection: AccusationSelection, state: InvestigationState): AccusationResult {
  const strength = getEvidenceStrength(state);
  if (!selection.killerId || !selection.assistantId) {
    return {
      title: "指认不完整",
      body: "梁安需要同时指出两名犯案对象。只有一个对象无法解释暴力杀人和案后清理两组行为。",
      success: false,
      revealIdentities: false
    };
  }

  const killerCorrect = selection.killerId === killerSubjectId;
  const assistantCorrect = selection.assistantId === assistantSubjectId;
  const reversed = selection.killerId === assistantSubjectId && selection.assistantId === killerSubjectId;

  if (killerCorrect && assistantCorrect && !strength.sufficient) {
    return {
      title: "高度怀疑，但无法抓获",
      body: `梁安的方向是对的，但证据链还不够。直接暴力证据 ${strength.killerHits.length}/4，现场处理证据 ${strength.assistantHits.length}/4；检方无法同时证明杀人行为和案后协助。`,
      success: false,
      revealIdentities: false
    };
  }

  if (killerCorrect && assistantCorrect && strength.sufficient) {
    return {
      title: "共犯关系成立",
      body: "梁安同时锁定动手者与协助者：许晓树负责近距离杀人，凌奇负责清理、误导和现场处理。两条证据链互相支撑，可以进入正式抓捕程序。",
      success: true,
      revealIdentities: true
    };
  }

  if (reversed) {
    return {
      title: "角色判断错误",
      body: "你找到了两个关键对象，但动手者与协助者的行为链被倒置。证据显示暴力钝击和案后清理属于不同的人。",
      success: false,
      revealIdentities: false
    };
  }

  if (killerCorrect || assistantCorrect) {
    return {
      title: "案件链条不完整",
      body: "你只锁定了其中一名共犯。另一名仍藏在匿名对象中，单独指认无法解释现场里的全部行为。",
      success: false,
      revealIdentities: false
    };
  }

  return {
    title: "指认偏离，真凶仍未落网",
    body: "这组对象无法解释门锁、钝击、凶器藏匿和案后清理之间的连续关系。真正的两名共犯仍在名单中。",
    success: false,
    revealIdentities: false
  };
}

export function getRevealedCulprits() {
  return subjects.filter((subject) => subject.trueIdentity);
}



export type CaseNumber = 1 | 2 | 3;

export function getClearedSubjectIds(caseNumber: CaseNumber, selections: WatchSelections): string[] {
  if (caseNumber < 3) return [];
  const firstCaseWatched = selections[1] ?? [];
  const provableInnocents = ["subject-a", "subject-b", "subject-d", "subject-i", "subject-k"];
  return firstCaseWatched.filter((id) => provableInnocents.includes(id)).slice(0, 2);
}

export function getCaseSubjects(caseNumber: CaseNumber, selections: WatchSelections = {}): AnonymousSubject[] {
  const cleared = new Set(getClearedSubjectIds(caseNumber, selections));
  const caseOneIds = ["subject-a", "subject-b", "subject-c", "subject-d", "subject-e", "subject-f", "subject-g", "subject-i", "subject-j", "subject-k"];
  const caseTwoIds = ["subject-a", "subject-b", "subject-c", "subject-d", "subject-e", "subject-f", "subject-g", "subject-h", "subject-j", "subject-l"];
  const caseThreeIds = ["subject-b", "subject-c", "subject-e", "subject-f", "subject-g", "subject-h", "subject-j", "subject-l", "subject-m", "subject-k", "subject-i", "subject-d", "subject-a"];
  const ids = caseNumber === 1 ? caseOneIds : caseNumber === 2 ? caseTwoIds : caseThreeIds.filter((id) => !cleared.has(id)).slice(0, 10);
  return ids.map((id) => subjects.find((subject) => subject.id === id)).filter((subject): subject is AnonymousSubject => Boolean(subject));
}

export function getCarryoverReports(caseNumber: CaseNumber, selections: WatchSelections): string[] {
  if (caseNumber < 2) return [];
  const previousWatched = selections[caseNumber - 1] ?? [];
  const reportIndex = caseNumber === 2 ? 0 : 1;
  return previousWatched
    .map((id) => {
      const subject = subjects.find((candidate) => candidate.id === id);
      const report = subject?.watchIntel[reportIndex];
      return subject && report ? `${subject.dossierCode}：${report}` : undefined;
    })
    .filter((report): report is string => Boolean(report));
}

export function getClearanceReports(caseNumber: CaseNumber, selections: WatchSelections): string[] {
  return getClearedSubjectIds(caseNumber, selections).map((id) => {
    const subject = subjects.find((candidate) => candidate.id === id);
    return `${subject?.dossierCode ?? "对象"}：警局秘密调查取得强证明，确认其无法完成核心犯案行为，已从本轮重点名单中排除。`;
  });
}

