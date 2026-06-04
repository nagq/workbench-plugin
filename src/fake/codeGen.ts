export type Relation = 'self' | 'spouse' | 'children' | 'parent';

export interface MemberItem {
  name?: string;
  certNo?: string;
  age?: number;
  birthday?: string;
  area?: string;
  relation?: Relation;
}

const RELATIONS: Record<Relation, number> = {
  self: 1,
  spouse: 2,
  children: 3,
  parent: 4,
};

export function genCode(params: {
  holder?: MemberItem;
  insured?: MemberItem[];
  phone?: string;
}): string {
  const { holder, insured, phone } = params;
  const policyHolder = holder
    ? {
        name: holder.name,
        certNo: holder.certNo,
        certType: 'I',
        phone,
        smsCode: '888888',
      }
    : {};

  const insuredList = insured?.map((item) => ({
    certType: 'I',
    hasHealthInform: 1,
    hasSocialInsurance: 'Y',
    relationToPH: RELATIONS[item.relation!],
    name: item.name,
    certNo: item.certNo,
  }));

  return `function update() {
  const query = Object.fromEntries(new URLSearchParams(window.location.search.slice(1)));
  const key = \`__storejs_template_browser_\${query.goodsCode}_\${query.version}__value\`;
  const data = JSON.parse(sessionStorage.getItem(key));

  const newData = {
      ...data,
      insuredList: ${JSON.stringify(insuredList)},
  };
  if (Object.keys(${JSON.stringify(policyHolder)}).length > 0) {
    newData['policyHolder'] = ${JSON.stringify(policyHolder)};
  }
  sessionStorage.setItem(key, JSON.stringify(newData));
  window.location.reload();
}
update();
`;
}

export function genCode2(params: {
  holder?: MemberItem;
  insured?: MemberItem[];
  phoneNo?: string;
}): string {
  const { holder, insured, phoneNo } = params;
  const policyHolder = holder
    ? {
        name: holder.name,
        certNo: holder.certNo,
        certType: 'I',
        phoneNo,
        validateCode: '123456',
      }
    : {};

  const insuredList = insured?.map((item) => ({
    holderRelation: item.relation,
    person: {
      certType: 'I',
      hasSocialInsurance: 'D',
      name: item.name,
      certNo: item.certNo,
    },
  }));

  return `function update() {
  const query = Object.fromEntries(new URLSearchParams(window.location.search.slice(1)));
  const key = \`__storejs_template_browser_\${query.insureConfigId}_\${query.goodsId}__persist:value\`;
  const data = JSON.parse(localStorage.getItem(key));

  const newData = {
      ...data,
      insuredList: ${JSON.stringify(insuredList)},
  };
  if (Object.keys(${JSON.stringify(policyHolder)}).length > 0) {
    newData['holder'] = ${JSON.stringify({ person: policyHolder })};
  }
  localStorage.setItem(key, JSON.stringify(newData));
  window.location.reload();
}
update();
`;
}

export function genCode3(params: {
  holder?: MemberItem;
  insured?: MemberItem[];
  phoneNo?: string;
}): string {
  const { holder, insured, phoneNo } = params;
  const policyHolder = holder
    ? {
        name: holder.name,
        certNo: holder.certNo,
        certType: 'I',
        phoneNo,
        validateCode: '123456',
      }
    : {};

  const insuredList = insured?.map((item) => ({
    holderRelation: item.relation,
    person: {
      certType: 'I',
      hasSocialInsurance: 'D',
      name: item.name,
      certNo: item.certNo,
    },
  }));

  return `function update() {
  const query = Object.fromEntries(new URLSearchParams(window.location.search.slice(1)));
  const key = \`__storejs_template_browser_\${query.insureConfigId}_\${query.goodsId}__persist:value\`;
  const parse = (data) => JSON.parse(JSON.parse(data));
  const stringify = (data) => JSON.stringify(JSON.stringify(data));

  const data = parse(localStorage.getItem(key));

  const newData = {
      ...data,
      insuredList: ${JSON.stringify(JSON.stringify(insuredList))},
  };
  if (Object.keys(${JSON.stringify(policyHolder)}).length > 0) {
    newData['holder'] = ${JSON.stringify(JSON.stringify({ person: policyHolder }))};
  }
  localStorage.setItem(key, stringify(newData));
  window.location.reload();
}
update();
`;
}
