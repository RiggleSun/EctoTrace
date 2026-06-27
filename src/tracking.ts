export type TrackingDifficulty = "advantage" | "standard" | "disadvantage";

export type CityPoint = {
  id: string;
  label: string;
  district: string;
  x: number;
  y: number;
  direction: "north" | "northeast" | "east" | "southeast" | "south" | "southwest" | "west" | "northwest" | "center";
  completed?: boolean;
  feedback: string;
  highlightIds?: string[];
};

export const targetPointByCase = {
  1: "laundry-yard",
  2: "hanged-tree",
  3: "hanged-tree"
} as const;

export const targetPointId = targetPointByCase[1];

export const cityPoints: CityPoint[] = [
  {
    id: "hotel-0107",
    label: "酒店 0107",
    district: "已完成现场",
    x: 50,
    y: 56,
    direction: "center",
    completed: true,
    feedback: "酒店现场已经完成封锁，不需要重复追踪。"
  },
  {
    id: "north-station",
    label: "北站储物区",
    district: "北区",
    x: 48,
    y: 13,
    direction: "north",
    feedback: "值班员记得有人半夜询问储物柜，但时间比案发窗口更早。线索偏弱。",
    highlightIds: ["old-cinema", "clinic-block"]
  },
  {
    id: "old-cinema",
    label: "旧影院后巷",
    district: "西北区",
    x: 23,
    y: 25,
    direction: "northwest",
    feedback: "后巷监控拍到一名可疑对象往北侧移动，衣袖像被临时拉低。北区和西北区值得继续看。",
    highlightIds: ["north-station", "clinic-block"]
  },
  {
    id: "clinic-block",
    label: "夜间诊所",
    district: "东北区",
    x: 74,
    y: 25,
    direction: "northeast",
    feedback: "诊所没有接诊异常伤者，但门口监控捕捉到一辆车绕向东北侧小路。",
    highlightIds: ["laundry-yard", "north-station"]
  },
  {
    id: "market-roof",
    label: "旧市场天台",
    district: "西区",
    x: 15,
    y: 50,
    direction: "west",
    feedback: "摊主说凌晨有人翻找垃圾桶。痕迹杂乱，像是有人故意把视线引向西侧。",
    highlightIds: ["old-cinema"]
  },
  {
    id: "laundry-yard",
    label: "洗衣厂后院",
    district: "东北外缘",
    x: 83,
    y: 45,
    direction: "northeast",
    feedback: "后院地面积水里有稀释血迹和清洁剂泡沫，下一轮犯案地点被确认。"
  },
  {
    id: "river-bridge",
    label: "河桥下层",
    district: "南区",
    x: 54,
    y: 84,
    direction: "south",
    feedback: "桥下有人丢弃深色布料，但纤维与酒店案不一致。这里更像无效干扰。",
    highlightIds: ["bus-depot", "hanged-tree"]
  },
  {
    id: "bus-depot",
    label: "公交停保场",
    district: "西南区",
    x: 28,
    y: 77,
    direction: "southwest",
    feedback: "保安看到有人往南边跑，但无法确认是否与案件有关。没有形成明确方向。",
    highlightIds: ["hanged-tree"]
  },
  {
    id: "warehouse-east",
    label: "东侧仓库",
    district: "东区",
    x: 87,
    y: 67,
    direction: "east",
    feedback: "仓库门禁显示异常开合，但现场没有清理液气味，像是另一条被包装过的路线。",
    highlightIds: ["laundry-yard", "clinic-block"]
  },
  {
    id: "hanged-tree",
    label: "海湾树下",
    district: "西南海湾",
    x: 17,
    y: 86,
    direction: "southwest",
    feedback: "废弃海湾边的树下发现悬挂尸体，衣物散落在泥地里。下一轮犯案地点被确认。"
  }
];

export function getTargetPointId(caseNumber: 1 | 2 | 3) {
  return targetPointByCase[caseNumber];
}

export function getTrackingDifficulty(count: number): TrackingDifficulty {
  if (count <= 3) return "advantage";
  if (count <= 6) return "standard";
  return "disadvantage";
}

export function getTrackingDifficultyText(difficulty: TrackingDifficulty) {
  if (difficulty === "advantage") return "提前逼近：下一案现场会留下更多漏洞。";
  if (difficulty === "standard") return "标准抵达：下一案现场按常规难度展开。";
  return "抵达偏晚：罪犯有时间清理，下一案部分线索消失或更难侦破。";
}
