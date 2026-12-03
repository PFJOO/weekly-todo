import type { DesignSystem, Page, SlideMeta } from '@open-slide/core';
import type { ReactNode } from 'react';
import banner from './assets/banner.jpg';
import qr from './assets/qr-intro.png';
import shotAlert from './assets/shot-alert.png';
import shotDetail from './assets/shot-detail.png';
import shotFavs from './assets/shot-favs.png';
import priceDetail from './assets/price-detail.png';
import priceMemo from './assets/price-memo.png';
import shotMobile from './assets/shot-mobile.png';
import shotUsage from './assets/shot-usage.png';

// 크리스마스 카페 밤: 서비스 화면과 같은 짙은 남색 + 골드 + 코랄
export const design: DesignSystem = {
  palette: { bg: '#13233f', text: '#ffffff', accent: '#ffb347' },
  fonts: {
    display: '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", system-ui, sans-serif',
    body: '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", system-ui, sans-serif',
  },
  typeScale: { hero: 130, body: 40 },
  radius: 20,
};

// 팔레트 밖에서 추가로 쓰는 색
const muted = '#b8c4dc';
const card = '#1c3058';
const line = '#34507f';
const coral = '#ff8a80';
const green = '#7fd6a0';
const amber = '#ffc766';
const gray = '#b8c4dc';
const candy = 'repeating-linear-gradient(135deg, #d94f4f 0 22px, #f7efe2 22px 44px)';
const bulbs =
  'radial-gradient(circle, #ffb347 0 9px, transparent 10px) 0 0 / 80px 40px repeat-x, radial-gradient(circle, #ff8a80 0 9px, transparent 10px) 40px 0 / 80px 40px repeat-x';

const fill = {
  width: '100%',
  height: '100%',
  background: 'var(--osd-bg)',
  color: 'var(--osd-text)',
  fontFamily: 'var(--osd-font-body)',
  letterSpacing: '-0.01em',
  boxSizing: 'border-box',
} as const;

const page = { ...fill, padding: '72px 120px 56px' } as const;

const H2 = ({ children }: { children: string }) => (
  <h2
    style={{
      fontFamily: 'var(--osd-font-display)',
      fontSize: 60,
      fontWeight: 800,
      lineHeight: 1.2,
      margin: 0,
    }}
  >
    {children}
  </h2>
);

const Eyebrow = ({ children }: { children: string }) => (
  <div
    style={{
      fontSize: 30,
      fontWeight: 700,
      color: 'var(--osd-accent)',
      letterSpacing: '0.1em',
      marginBottom: 12,
    }}
  >
    {children}
  </div>
);

const Note = ({ children }: { children: ReactNode }) => (
  <p style={{ fontSize: 30, color: muted, margin: 0, lineHeight: 1.4 }}>{children}</p>
);

const Panel = ({
  title,
  color,
  children,
  flex = 1,
}: {
  title: string;
  color: string;
  children: ReactNode;
  flex?: number;
}) => (
  <div
    style={{
      flex,
      background: card,
      border: `2px solid ${line}`,
      borderTop: `10px solid ${color}`,
      borderRadius: 'var(--osd-radius)',
      padding: '30px 40px',
    }}
  >
    <div style={{ fontSize: 44, fontWeight: 800, color, marginBottom: 20 }}>{title}</div>
    {children}
  </div>
);

const Item = ({ n, children }: { n: string; children: ReactNode }) => (
  <div style={{ display: 'flex', gap: 16, fontSize: 34, lineHeight: 1.45, marginBottom: 14 }}>
    <span style={{ color: 'var(--osd-accent)', fontWeight: 800, width: 40, flexShrink: 0 }}>{n}</span>
    <span>{children}</span>
  </div>
);

// 큰 스크린샷의 일부만 보이게 자르는 틀 (비율 유지, 위치만 이동)
const Crop = ({
  src,
  alt,
  w,
  h,
  imgW,
  left,
  top,
  radius = 20,
  border = 2,
}: {
  src: string;
  alt: string;
  w: number;
  h: number;
  imgW: number;
  left: number;
  top: number;
  radius?: number;
  border?: number;
}) => (
  <div
    style={{
      position: 'relative',
      width: w,
      height: h,
      overflow: 'hidden',
      borderRadius: radius,
      border: `${border}px solid ${line}`,
      boxSizing: 'content-box',
      flexShrink: 0,
    }}
  >
    <img
      src={src}
      alt={alt}
      style={{ position: 'absolute', left: -left, top: -top, width: imgW, maxWidth: 'none', height: 'auto' }}
    />
  </div>
);

/* ---------- 1. 표지 ---------- */
const Cover: Page = () => (
  <div style={{ ...fill, display: 'flex', flexDirection: 'column' }}>
    <img
      src={banner}
      alt="눈 내리는 크리스마스 마켓 배너"
      style={{ width: '100%', height: 380, objectFit: 'cover', objectPosition: 'center 40%', display: 'block' }}
    />
    <div style={{ height: 16, background: candy }} />
    <div
      style={{
        flex: 1,
        padding: '0 160px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
      }}
    >
      <Eyebrow>AX-STARTUP 부트캠프 · 프로젝트 발표</Eyebrow>
      <h1
        style={{
          fontFamily: 'var(--osd-font-display)',
          fontSize: 'var(--osd-size-hero)',
          fontWeight: 900,
          lineHeight: 1.15,
          margin: '0 0 28px',
        }}
      >
        프랜차이즈 카페 신메뉴
      </h1>
      <p style={{ fontSize: 44, color: 'var(--osd-text)', margin: '0 0 20px', lineHeight: 1.4 }}>
        출근길 3초, 오늘 새로 나온 메뉴를 확인하고 ♥ 찜해 두세요
      </p>
      <p style={{ fontSize: 34, color: muted, margin: 0, lineHeight: 1.4 }}>
        카페 7곳 · 공식 사이트에서 자동 수집 · 로그인 없이 바로
      </p>
    </div>
  </div>
);

/* ---------- 2. 문제 정의 ---------- */
const Problem: Page = () => (
  <div style={page}>
    <Eyebrow>문제 정의</Eyebrow>
    <H2>문제: 신메뉴를 알려면 카페를 하나씩 열어봐야 해요</H2>
    <div style={{ display: 'flex', gap: 40, marginTop: 40 }}>
      <Panel title="사용 장면 (가설)" color={amber}>
        <Item n="①">평일 아침 8시 20분, 회사로 걷는 길</Item>
        <Item n="②">오늘은 뭘 마실지 정하지 못함</Item>
        <Item n="③">카페 앱·SNS를 하나씩 열어 신메뉴를 찾아봄</Item>
      </Panel>
      <Panel title="직접 확인한 사실" color={green}>
        <Item n="①">신메뉴 표시가 있는 공식 사이트는 7곳 중 4곳</Item>
        <Item n="②">메가커피·컴포즈커피는 표시가 없고, 할리스는 구분할 방법이 없음</Item>
        <Item n="③">'11월 신메뉴'를 검색해 보니 날짜가 불분명한 기사가 많았음</Item>
      </Panel>
    </div>
    <div
      style={{
        marginTop: 36,
        background: card,
        border: '2px solid var(--osd-accent)',
        borderRadius: 'var(--osd-radius)',
        padding: '24px 40px',
        fontSize: 36,
        fontWeight: 700,
        lineHeight: 1.4,
      }}
    >
      대상 사용자(카페를 자주 가는 직장인·대학생)는 아직 가정이에요 → 검증 예정
    </div>
  </div>
);

/* ---------- 3. 해결: 핵심 흐름 ---------- */
const FlowCard = ({ n, title, desc }: { n: string; title: string; desc: string }) => (
  <div
    style={{
      flex: 1,
      background: card,
      border: `2px solid ${line}`,
      borderRadius: 'var(--osd-radius)',
      padding: '36px 36px 40px',
    }}
  >
    <div
      style={{
        width: 80,
        height: 80,
        borderRadius: 40,
        background: 'var(--osd-accent)',
        color: 'var(--osd-bg)',
        fontSize: 44,
        fontWeight: 800,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
      }}
    >
      {n}
    </div>
    <div style={{ fontSize: 50, fontWeight: 800, marginBottom: 14 }}>{title}</div>
    <div style={{ fontSize: 34, color: muted, lineHeight: 1.5 }}>{desc}</div>
  </div>
);

const Arrow = () => (
  <div style={{ fontSize: 64, color: 'var(--osd-accent)', fontWeight: 800, alignSelf: 'center' }}>→</div>
);

const Solution: Page = () => (
  <div style={page}>
    <Eyebrow>해결 · 핵심 흐름</Eyebrow>
    <H2>해결: 알림 → 상세 → 찜, 한 화면에서</H2>
    <div style={{ display: 'flex', gap: 20, marginTop: 56, alignItems: 'stretch' }}>
      <FlowCard n="1" title="새 메뉴 알림" desc="열면 '마지막 방문 이후 새 메뉴 N개'를 알려줘요. 🔔 관심 카페는 먼저 보여줘요." />
      <Arrow />
      <FlowCard n="2" title="상세 확인" desc="사진·출시일·영양정보(있는 카페)·참고 가격·내 가격 메모·공식 사이트 링크까지 한 번에" />
      <Arrow />
      <FlowCard n="3" title="찜" desc="♥로 모아 두면 여러 카페의 메뉴를 한 목록으로 볼 수 있어요" />
    </div>
    <p
      style={{
        fontSize: 38,
        fontWeight: 700,
        color: 'var(--osd-accent)',
        marginTop: 56,
        marginBottom: 0,
      }}
    >
      로그인·개인정보 입력 없음 · 찜과 기록은 내 기기에만 저장
    </p>
  </div>
);

/* ---------- 4. 데모 ① 알림 ---------- */
const Bubble = ({ children }: { children: string }) => (
  <div
    style={{
      flex: 1,
      background: card,
      border: `2px solid ${coral}`,
      borderRadius: 'var(--osd-radius)',
      padding: '18px 28px',
      fontSize: 32,
      fontWeight: 700,
      lineHeight: 1.35,
      display: 'flex',
      alignItems: 'center',
    }}
  >
    {children}
  </div>
);

const DemoAlert: Page = () => (
  <div style={page}>
    <Eyebrow>데모 ① 알림</Eyebrow>
    <H2>데모 ① 알림: 열자마자 새 메뉴가 보여요</H2>
    <div style={{ display: 'flex', gap: 56, marginTop: 24, justifyContent: 'center', alignItems: 'flex-start' }}>
      <Crop src={shotAlert} alt="데스크톱 알림 화면" w={1040} h={552} imgW={1156} left={58} top={0} />
      <Crop src={shotMobile} alt="휴대폰 알림 화면" w={290} h={552} imgW={290} left={0} top={0} radius={32} border={6} />
    </div>
    <div style={{ display: 'flex', gap: 24, marginTop: 24 }}>
      <Bubble>마지막 방문(11/30) 이후 새 메뉴 9개</Bubble>
      <Bubble>🔔 관심 카페(컴포즈) 1개를 먼저</Bubble>
      <Bubble>'확인했어요'로 접기</Bubble>
    </div>
    <div style={{ marginTop: 16 }}>
      <Note>※ 화면의 방문 기록은 시연용으로 만든 값이에요 (실제 사용자 데이터 아님)</Note>
    </div>
  </div>
);

/* ---------- 5. 데모 ② 상세와 찜 ---------- */
const Bullet = ({ children }: { children: string }) => (
  <div style={{ display: 'flex', gap: 14, fontSize: 30, lineHeight: 1.45, marginBottom: 10 }}>
    <span style={{ color: 'var(--osd-accent)', fontWeight: 800 }}>•</span>
    <span>{children}</span>
  </div>
);

const DemoDetail: Page = () => (
  <div style={page}>
    <Eyebrow>데모 ② 상세와 찜</Eyebrow>
    <H2>데모 ② 상세와 찜: 공식 정보를 보고, 마음에 들면 ♥</H2>
    <div style={{ display: 'flex', gap: 48, marginTop: 28, alignItems: 'flex-start' }}>
      <Crop src={shotDetail} alt="메뉴 상세 창" w={580} h={720} imgW={1333} left={371} top={605} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <Crop src={shotFavs} alt="찜 목록 화면" w={1030} h={384} imgW={1240} left={87} top={585} />
        <div style={{ marginTop: 24 }}>
          <Bullet>영양정보: 공식 사이트 표기 그대로 (스타벅스·컴포즈에서 가져옴)</Bullet>
          <Bullet>가격: 공식 사이트에 없어서 '참고 가격'과 '내 가격 메모'로 보완 (다음 장)</Bullet>
          <Bullet>찜한 메뉴는 카페가 달라도 한 목록으로</Bullet>
        </div>
      </div>
    </div>
  </div>
);

/* ---------- 6. 가격 ---------- */
const PCard = ({ title, color, children }: { title: string; color: string; children: ReactNode }) => (
  <div
    style={{
      background: card,
      border: `2px solid ${line}`,
      borderTop: `8px solid ${color}`,
      borderRadius: 'var(--osd-radius)',
      padding: '18px 32px 20px',
    }}
  >
    <div style={{ fontSize: 38, fontWeight: 800, color, marginBottom: 10 }}>{title}</div>
    {children}
  </div>
);

const PriceShot = ({ src, alt, w }: { src: string; alt: string; w: number }) => (
  <img
    src={src}
    alt={alt}
    style={{
      width: w,
      maxWidth: 'none',
      height: 'auto',
      display: 'block',
      borderRadius: 16,
      border: `2px solid ${line}`,
      boxSizing: 'border-box',
    }}
  />
);

const Price: Page = () => (
  <div style={{ ...page, padding: '48px 120px 40px' }}>
    <H2>가격: 공식 사이트 7곳 모두에 없어서, 이렇게 다뤘어요</H2>
    <div style={{ display: 'flex', gap: 40, marginTop: 24, alignItems: 'flex-start' }}>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <PCard title="조사 결과 (2026-12-03)" color={amber}>
          <Bullet>7곳 모두 메뉴 목록·상세에 가격이 없었어요</Bullet>
          <Bullet>스타벅스는 가격 칸이 비어 있고, 투썸은 0으로 되어 있었어요</Bullet>
          <Bullet>매장마다 가격이 달라서일 것으로 추측해요 (확인한 사실은 아니에요)</Bullet>
        </PCard>
        <PCard title="방법 ① 참고 가격" color={green}>
          <Bullet>언론 보도 본문에서 가격이 확인된 것만</Bullet>
          <Bullet>출처와 날짜 표시 · '공식 값이 아니에요' 안내</Bullet>
          <Bullet>지금은 2개 메뉴뿐 (투썸 크초생 42,000원, 스타벅스 노엘 트리 케이크 109,000원 · 2026-11 보도 기준)</Bullet>
        </PCard>
        <PCard title="방법 ② 내 가격 메모" color={coral}>
          <Bullet>내가 확인한 가격을 직접 적어 둬요 · 내 기기에만 저장돼요</Bullet>
        </PCard>
      </div>
      <div style={{ width: 460, flexShrink: 0 }}>
        <PriceShot src={priceDetail} alt="참고 가격이 표시된 상세 화면" w={460} />
        <div style={{ height: 14 }} />
        <PriceShot src={priceMemo} alt="내 가격 메모 화면" w={460} />
        <div style={{ marginTop: 8 }}>
          <Note>※ 메모에 입력한 5,000원은 시연용 값이에요</Note>
        </div>
      </div>
    </div>
    <div
      style={{
        marginTop: 12,
        background: card,
        border: '2px solid var(--osd-accent)',
        borderRadius: 'var(--osd-radius)',
        padding: '12px 32px',
        fontSize: 34,
        fontWeight: 700,
        lineHeight: 1.35,
      }}
    >
      정확한 가격을 모든 메뉴에 보여주려면 카페와의 제휴·앱 연동이 필요해요 → 수익모델 A와 연결
    </div>
  </div>
);

/* ---------- 7. 데이터와 자동 수집 ---------- */
const Row = ({ name, count }: { name: string; count: string }) => (
  <div
    style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      fontSize: 34,
      padding: '9px 0',
      borderBottom: `1px solid ${line}`,
    }}
  >
    <span>{name}</span>
    <span style={{ fontWeight: 800 }}>{count}</span>
  </div>
);

const FlowBox = ({ children }: { children: string }) => (
  <div
    style={{
      flex: 1,
      background: card,
      border: `2px solid ${line}`,
      borderRadius: 'var(--osd-radius)',
      padding: '16px 12px',
      textAlign: 'center',
      fontSize: 32,
      fontWeight: 800,
    }}
  >
    {children}
  </div>
);

const SmallArrow = () => (
  <div style={{ fontSize: 44, color: 'var(--osd-accent)', fontWeight: 800 }}>→</div>
);

const Data: Page = () => (
  <div style={page}>
    <Eyebrow>데이터와 자동 수집</Eyebrow>
    <H2>데이터: 카페마다 얻을 수 있는 정보가 달라요</H2>
    <div style={{ display: 'flex', gap: 32, marginTop: 28 }}>
      <Panel title="공식 신메뉴 표시를 그대로" color={green} flex={1.15}>
        <Row name="스타벅스" count="44개" />
        <Row name="이디야커피" count="8개" />
        <Row name="빽다방" count="13개" />
        <Row name="투썸플레이스" count="13개" />
      </Panel>
      <Panel title="추정 (공식 표시 없음)" color={amber}>
        <Row name="컴포즈커피" count="12개" />
        <Row name="메가커피" count="6개" />
      </Panel>
      <Panel title="확인 불가" color={gray}>
        <div style={{ fontSize: 34, padding: '9px 0' }}>할리스</div>
        <div style={{ fontSize: 30, color: muted, lineHeight: 1.45 }}>공식 사이트 링크로 안내</div>
      </Panel>
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 28 }}>
      <FlowBox>공식 사이트</FlowBox>
      <SmallArrow />
      <FlowBox>수집 프로그램</FlowBox>
      <SmallArrow />
      <FlowBox>데이터 파일</FlowBox>
      <SmallArrow />
      <FlowBox>웹 화면(Vercel)</FlowBox>
    </div>
    <div style={{ fontSize: 32, lineHeight: 1.5, marginTop: 20 }}>
      <div>• GitHub이 3시간마다 확인하고, 신메뉴가 바뀔 때만 반영해요</div>
      <div>• 투썸·컴포즈: 클라우드 접속이 막혀 PC가 켜진 동안 3시간마다 갱신</div>
    </div>
    <div style={{ marginTop: 10 }}>
      <Note>개수는 2026-12-03 기준이며 이후 달라질 수 있어요</Note>
    </div>
  </div>
);

/* ---------- 7. 정직 원칙과 한계 ---------- */
const Principle: Page = () => (
  <div style={page}>
    <Eyebrow>정직 원칙과 한계</Eyebrow>
    <H2>원칙: 확인 안 된 정보는 만들지 않아요</H2>
    <div style={{ display: 'flex', gap: 40, marginTop: 44 }}>
      <Panel title="이렇게 지켜요" color={green}>
        <Item n="•">추정은 '신메뉴 추정'이라고 눈에 띄게 표시</Item>
        <Item n="•">자동 확인이 안 되는 카페는 이유를 밝히고 공식 링크 제공</Item>
        <Item n="•">사이트를 못 읽으면 이전 목록을 유지하고 경고 표시</Item>
        <Item n="•">굿즈(텀블러 등)는 신메뉴에서 제외</Item>
      </Panel>
      <Panel title="알려진 한계" color={coral}>
        <Item n="•">공식 사이트 구조가 바뀌면 수집이 멈출 수 있어요</Item>
        <Item n="•">이용약관은 아직 검토하지 못했어요 (상업화 전 필수)</Item>
        <Item n="•">가격은 자동 수집이 안 돼요 (공식 사이트에 없음). 참고 가격은 일부 메뉴만이에요</Item>
        <Item n="•">추정은 실제와 다를 수 있어요</Item>
      </Panel>
    </div>
  </div>
);

/* ---------- 8. 수요 검증 계획 ---------- */
const StepCard = ({ tag, title, desc }: { tag: string; title: string; desc: string }) => (
  <div
    style={{
      flex: 1,
      background: card,
      border: `2px solid ${line}`,
      borderRadius: 'var(--osd-radius)',
      padding: '22px 32px 26px',
    }}
  >
    <div style={{ fontSize: 30, fontWeight: 800, color: 'var(--osd-accent)', marginBottom: 4 }}>{tag}</div>
    <div style={{ fontSize: 40, fontWeight: 800, marginBottom: 8 }}>{title}</div>
    <div style={{ fontSize: 30, color: muted, lineHeight: 1.45 }}>{desc}</div>
  </div>
);

const Validation: Page = () => (
  <div style={page}>
    <Eyebrow>수요 검증 계획</Eyebrow>
    <H2>수요 검증: 아직 안 했어요. 이렇게 확인할 거예요</H2>
    <div style={{ display: 'flex', gap: 24, marginTop: 28 }}>
      <StepCard tag="1 · 대상" title="카페를 자주 가는 사람 10명" desc="주 2~3회 이상" />
      <StepCard tag="2 · 방법" title="7일 · 링크 한 줄만" desc="전달, 설명 없이 · 중간 연락 없음" />
      <StepCard tag="3 · 측정" title="'내 사용 기록'" desc="(방문한 날·찜·가격 메모·관심 카페), 각자 기기에 저장" />
    </div>
    <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24 }}>
      <Crop src={shotUsage} alt="내 사용 기록 화면" w={1000} h={160} imgW={1000} left={0} top={0} radius={16} />
    </div>
    <div
      style={{
        marginTop: 24,
        background: card,
        border: '2px solid var(--osd-accent)',
        borderRadius: 'var(--osd-radius)',
        padding: '20px 40px',
        fontSize: 36,
        fontWeight: 800,
        lineHeight: 1.4,
      }}
    >
      성공 기준: 10명 중 5명 이상이 7일 안에 2일 이상 방문 · 5명 이상이 찜 사용
    </div>
    <div style={{ marginTop: 16 }}>
      <Note>
        숫자는 학습용 목표치예요(통계적 근거 없음). 기준에 못 미치면 타깃과 기능을 다시 정해요. 현재 상태: 아직 실시 전
      </Note>
    </div>
  </div>
);

/* ---------- 9. 수익모델 (가설) ---------- */
const MRow = ({
  a,
  b,
  c,
  head = false,
}: {
  a: string;
  b: string;
  c: string;
  head?: boolean;
}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 24,
      padding: head ? '14px 32px' : '20px 32px',
      borderBottom: `1px solid ${line}`,
      fontSize: head ? 30 : 34,
      fontWeight: head ? 800 : 600,
      color: head ? 'var(--osd-accent)' : 'var(--osd-text)',
      lineHeight: 1.35,
    }}
  >
    <div style={{ width: 440, flexShrink: 0, fontWeight: 800 }}>{a}</div>
    <div style={{ width: 400, flexShrink: 0 }}>{b}</div>
    <div style={{ flex: 1 }}>{c}</div>
  </div>
);

const Revenue: Page = () => (
  <div style={page}>
    <Eyebrow>수익모델 (가설)</Eyebrow>
    <H2>수익모델: 가설이에요. 신뢰 원칙과 부딪히면 안 해요</H2>
    <div
      style={{
        marginTop: 36,
        background: card,
        border: `2px solid ${line}`,
        borderRadius: 'var(--osd-radius)',
        overflow: 'hidden',
      }}
    >
      <MRow head a="후보" b="누가 내나" c="핵심" />
      <MRow a="A 주문 연결(제휴)" b="카페·주문 플랫폼" c="가격이 공식 사이트에 없어 제휴·앱 연동이 있어야 정확한 가격 제공 가능 / 제휴 가능 여부 미확인" />
      <MRow a="B 스폰서 노출(광고)" b="카페" c="정직 원칙과 충돌 위험 → 당분간 안 함" />
      <MRow a="C 프리미엄 알림" b="사용자" c="개인이 낼지 미검증" />
      <MRow a="D B2B 신메뉴 모니터링" b="점주·창업 준비자·마케터" c="수집 파이프라인이 곧 제품 / 약관·제휴 필요" />
    </div>
    <div
      style={{
        marginTop: 32,
        border: '2px solid var(--osd-accent)',
        borderRadius: 'var(--osd-radius)',
        padding: '22px 40px',
        fontSize: 38,
        fontWeight: 800,
        color: 'var(--osd-accent)',
        lineHeight: 1.35,
      }}
    >
      지금은 무료 → 첫 수익 가설은 D(B2B) · 점주 3~5명 인터뷰로 검증
    </div>
    <div style={{ marginTop: 20 }}>
      <Note>시장 규모·가격은 근거가 없어서 쓰지 않았어요. 가격은 검증 뒤에 정해요.</Note>
    </div>
  </div>
);

/* ---------- 10. 다음 단계 ---------- */
const Next = ({ n, text }: { n: string; text: string }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 32, fontSize: 42, fontWeight: 700 }}>
    <span style={{ color: 'var(--osd-accent)', fontSize: 56, fontWeight: 900, width: 64 }}>{n}</span>
    <span>{text}</span>
  </div>
);

const NextSteps: Page = () => (
  <div style={page}>
    <Eyebrow>다음 단계</Eyebrow>
    <H2>다음 단계</H2>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 36, marginTop: 64 }}>
      <Next n="①" text="10명·7일 실험을 실행하고 결과로 타깃 확정" />
      <Next n="②" text="알림 채널 확장: 메신저·이메일 (계정·비밀 키 필요)" />
      <Next n="③" text="공식 사이트 이용약관 확인 → 상업화 전 허락·제휴" />
      <Next n="④" text="가격: 카페와 제휴·앱 연동 가능성 확인 · 할리스 신메뉴 확인 방법 찾기" />
      <Next n="⑤" text="PC가 꺼져 있어도 투썸·컴포즈가 갱신되게 개선" />
    </div>
  </div>
);

/* ---------- 11. 마무리 ---------- */
const Closing: Page = () => (
  <div style={{ ...fill, display: 'flex', flexDirection: 'column' }}>
    <div style={{ height: 60, background: bulbs, backgroundPosition: '0 20px, 40px 20px', backgroundRepeat: 'repeat-x' }} />
    <div style={{ height: 16, background: candy }} />
    <div
      style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 160px',
      }}
    >
      <div>
        <h1
          style={{
            fontFamily: 'var(--osd-font-display)',
            fontSize: 150,
            fontWeight: 900,
            lineHeight: 1.1,
            margin: '0 0 24px',
          }}
        >
          감사합니다
        </h1>
        <p style={{ fontSize: 64, fontWeight: 800, color: 'var(--osd-accent)', margin: 0 }}>질문 받겠습니다</p>
      </div>
      <div style={{ textAlign: 'center' }}>
        <img
          src={qr}
          alt="서비스 소개서로 연결되는 QR코드"
          style={{
            width: 340,
            height: 340,
            display: 'block',
            background: '#ffffff',
            borderRadius: 'var(--osd-radius)',
            border: `2px solid ${line}`,
          }}
        />
        <div style={{ fontSize: 36, fontWeight: 800, marginTop: 16 }}>서비스 소개서</div>
        <div style={{ fontSize: 30, color: muted, marginTop: 14, lineHeight: 1.5 }}>
          서비스 weekly-todo-lac.vercel.app/mvp
          <br />
          소개서 weekly-todo-lac.vercel.app/intro
        </div>
      </div>
    </div>
    <div style={{ height: 16, background: candy }} />
  </div>
);

/* ---------- 부록 1. 지원하는 카페 7곳 ---------- */
const CafeRow = ({ name, how }: { name: string; how: string }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      padding: '14px 32px',
      borderBottom: `1px solid ${line}`,
      fontSize: 32,
      lineHeight: 1.4,
    }}
  >
    <div style={{ width: 300, flexShrink: 0, fontWeight: 800 }}>{name}</div>
    <div style={{ flex: 1, color: muted }}>{how}</div>
  </div>
);

const AppendixCafes: Page = () => (
  <div style={page}>
    <Eyebrow>부록 1 · 질문 때 사용</Eyebrow>
    <H2>지원하는 카페 7곳 상세</H2>
    <div
      style={{
        marginTop: 36,
        background: card,
        border: `2px solid ${line}`,
        borderRadius: 'var(--osd-radius)',
        overflow: 'hidden',
      }}
    >
      <CafeRow name="스타벅스" how="공식 메뉴 데이터의 신메뉴 표시와 출시일, 영양정보·상세 링크" />
      <CafeRow name="이디야커피" how="공식 메뉴판의 NEW 아이콘" />
      <CafeRow name="빽다방" how="공식 '신메뉴' 페이지 목록" />
      <CafeRow name="투썸플레이스" how="공식 메뉴판의 New 배지(굿즈 제외)" />
      <CafeRow name="컴포즈커피" how="등록 번호가 큰(최근 등록된) 순서로 12개를 신메뉴로 추정, 영양정보·상세 링크" />
      <CafeRow name="메가커피" how="메뉴 이미지가 최근 60일 안에 올라온 메뉴를 추정" />
      <CafeRow name="할리스" how="신메뉴 표시가 없어 공식 사이트 링크만 안내" />
    </div>
  </div>
);

/* ---------- 부록 2. 알아두면 좋은 점 ---------- */
const Know = ({ title, desc }: { title: string; desc: string }) => (
  <div
    style={{
      background: card,
      border: `2px solid ${line}`,
      borderRadius: 'var(--osd-radius)',
      padding: '36px 44px',
    }}
  >
    <div style={{ fontSize: 42, fontWeight: 800, marginBottom: 12, lineHeight: 1.3 }}>{title}</div>
    <div style={{ fontSize: 34, color: muted, lineHeight: 1.5 }}>{desc}</div>
  </div>
);

const AppendixNotes: Page = () => (
  <div style={page}>
    <Eyebrow>부록 2 · 질문 때 사용</Eyebrow>
    <H2>알아두면 좋은 점</H2>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 36, marginTop: 56 }}>
      <Know title="가격은 공식 값이 아니에요" desc="참고 가격(보도 기준·출처 표시)과 내 메모만 보여줘요. 주문 전에 공식 앱·매장에서 확인해 주세요" />
      <Know title="'새로 올라옴' 기준" desc="출시일이 있으면 출시일, 없으면 우리가 처음 발견한 날" />
      <Know title="추정은 틀릴 수 있어요" desc="메가·컴포즈" />
      <Know title="사이트 개편 시" desc="해당 카페 수집이 잠시 멈춰요" />
    </div>
  </div>
);

export const meta: SlideMeta = {
  title: '프랜차이즈 카페 신메뉴',
  createdAt: '2026-11-26T08:24:00.737Z',
};

export const notes: (string | undefined)[] = [
  `안녕하세요. 저는 '프랜차이즈 카페 신메뉴'를 만들었습니다. 한 줄로 말하면, 출근길에 카페에 들르기 전에 '오늘 새로 나온 메뉴가 뭐지?'를 3초 안에 확인하고, 마음에 드는 건 찜해 두는 서비스입니다. 오늘은 무엇을 만들었는지뿐 아니라, 아직 확인하지 못한 것과 앞으로 검증할 방법까지 솔직하게 말씀드리겠습니다.`,
  `문제부터 말씀드리겠습니다. 가상의 장면입니다. 평일 아침, 회사로 걸어가는 길에 오늘 뭘 마실지 정하지 못했다고 해 볼게요. 신메뉴가 궁금하면 카페 앱이나 SNS를 하나씩 열어 봐야 합니다. 실제로 저희가 일곱 곳을 조사해 보니, 공식 사이트에 신메뉴 표시가 있는 곳은 네 곳뿐이었고, 검색으로 찾아봐도 날짜가 불분명한 기사가 많았습니다. 다만 이런 불편을 느끼는 사람이 실제로 많은지는 아직 검증하지 못한 가정이라는 점을 먼저 밝힙니다.`,
  `그래서 핵심 흐름을 세 단계로 만들었습니다. 첫째, 알림입니다. 화면을 열면 마지막 방문 이후 새로 올라온 메뉴를 알려주고, 관심 카페로 지정한 곳은 먼저 보여줍니다. 둘째, 상세입니다. 카드를 누르면 사진, 출시일, 영양정보, 그리고 가격 관련 정보와 공식 사이트 링크를 보여줍니다. 가격은 조금 뒤에 따로 설명드리겠습니다. 셋째, 찜입니다. 마음에 드는 메뉴를 하트로 모아 두면 여러 카페 메뉴를 한 목록으로 볼 수 있습니다. 로그인이 없고, 찜 기록은 내 기기에만 저장됩니다.`,
  `이것이 첫 화면입니다. 마지막으로 방문한 날짜 이후 새로 올라온 메뉴가 아홉 개라고 알려주고, 제가 관심 카페로 켜 둔 컴포즈의 새 메뉴를 먼저 보여줍니다. '확인했어요'를 누르면 접힙니다. 한 가지 밝히면, 이 화면의 방문 기록은 시연을 위해 만든 값이고 실제 사용자 데이터가 아닙니다. 휴대폰에서도 같은 화면이 열립니다.`,
  `카드를 누르면 상세가 열립니다. 스타벅스 신메뉴의 칼로리, 당류, 카페인 같은 영양정보를 공식 사이트 값 그대로 보여줍니다. 가격은 공식 사이트에 없었는데, 이건 바로 다음 장에서 말씀드리겠습니다. 하트를 누르면 찜이 되고, 찜 목록에서는 카페가 달라도 한곳에 모아 봅니다.`,
  `가격입니다. 신메뉴를 고를 때 가격도 궁금하다는 의견을 받아서 공식 사이트 일곱 곳을 모두 조사했습니다. 결과는, 메뉴 목록과 상세 어디에도 가격이 없었습니다. 스타벅스는 가격 칸이 비어 있었고 투썸은 0으로 되어 있었습니다. 매장마다 가격이 달라서일 것으로 추측하지만 확인한 사실은 아닙니다. 그래서 가격을 지어내지 않고 두 가지 방법으로 다뤘습니다. 첫째, 참고 가격입니다. 언론 보도 본문에서 가격이 명시된 것만 사람이 확인해 출처와 날짜를 붙였고, 공식 값이 아니라고 표시합니다. 지금은 투썸 크초생과 스타벅스 노엘 트리 케이크, 두 메뉴뿐입니다. 둘째, 내 가격 메모입니다. 사용자가 확인한 가격을 직접 적어 두면 내 기기에만 저장됩니다. 화면의 5천 원은 시연용 값입니다. 모든 메뉴에 정확한 가격을 보여주려면 카페와의 제휴나 앱 연동이 필요하고, 이것이 수익모델과 연결됩니다.`,
  `데이터입니다. 카페마다 얻을 수 있는 정보가 다릅니다. 스타벅스, 이디야, 빽다방, 투썸은 공식 사이트의 신메뉴 표시를 그대로 가져옵니다. 컴포즈와 메가커피는 표시가 없어서 최근 등록 기준으로 추정하고, 화면에 추정이라고 표시합니다. 할리스는 구분할 방법을 못 찾아 공식 사이트 링크로 안내합니다. 수집은 GitHub이 3시간마다 자동으로 하고, 목록이 바뀔 때만 반영합니다. 투썸과 컴포즈는 클라우드 서버 접속이 막혀서, 제 PC의 예약 작업이 PC가 켜져 있는 동안 3시간마다 갱신합니다. 숫자는 2026년 12월 3일 기준입니다.`,
  `이 서비스에서 가장 지키려는 원칙은 확인되지 않은 정보를 만들지 않는 것입니다. 추정은 추정이라고 표시하고, 못 하는 것은 이유를 밝히고 링크로 안내하고, 사이트를 못 읽으면 이전 목록을 유지하면서 경고를 보여줍니다. 오늘 점검하다가 스타벅스 목록에 텀블러 같은 굿즈가 섞여 있는 것을 발견해서 제외하기도 했습니다. 한계도 분명합니다. 사이트가 개편되면 수집이 멈출 수 있고, 가격은 공식 사이트에 없어서 자동으로 가져오지 못하며, 이용약관은 아직 검토하지 못했습니다. 상업적으로 쓰려면 반드시 확인해야 합니다.`,
  `가장 중요한 부분입니다. 이 서비스에 수요가 있는지는 아직 검증하지 못했습니다. 그래서 계획을 먼저 정했습니다. 카페를 자주 가는 열 명에게 링크 한 줄만 전달하고, 설명 없이 7일 동안 두고 봅니다. 몇 번 다시 들어왔는지는 서버에 통계가 없어서, 각자 기기에 방문한 날을 기록하는 '내 사용 기록'(찜과 가격 메모 개수도 함께)을 만들었습니다. 7일 뒤 그 기록을 설문에 붙여 넣게 합니다. 성공 기준은 열 명 중 다섯 명 이상이 이틀 이상 방문하는 것으로 미리 정했고, 이 숫자는 학습용 목표입니다. 못 미치면 타깃과 기능을 다시 정하겠습니다.`,
  `수익모델도 가설 단계입니다. 네 가지 후보를 비교했습니다. 제휴, 스폰서 광고, 프리미엄 알림, 그리고 점주나 창업 준비자를 위한 신메뉴 모니터링입니다. 광고는 정직하게 보여준다는 원칙과 부딪힐 수 있어서 당분간 하지 않습니다. 지금은 무료로 두고, 첫 수익 가설은 B2B 모니터링으로 잡았습니다. 이미 만든 자동 수집 파이프라인이 곧 제품이기 때문입니다. 특히 가격은 공식 사이트에 없기 때문에, 정확한 가격을 보여주려면 카페와의 제휴가 필요하다는 점이 첫 번째 후보와 연결됩니다. 점주 서너 명을 인터뷰해서 정말 필요한지 확인하겠습니다. 시장 규모나 가격 같은 숫자는 근거가 없어서 일부러 쓰지 않았습니다.`,
  `다음 단계입니다. 가장 먼저 열 명 7일 실험을 실행해서 타깃을 확정하겠습니다. 그다음 알림을 이메일이나 메신저로 확장하는데, 계정과 비밀 키가 필요해서 이번에는 앱 안 알림까지만 만들었습니다. 이용약관 확인, 가격은 카페와의 제휴나 앱 연동 가능성 확인, 할리스 확인 방법 찾기, 그리고 지금은 PC가 켜져 있을 때만 갱신되는 투썸과 컴포즈를, PC가 꺼져 있어도 갱신되게 개선하는 것도 남아 있습니다.`,
  `정리하겠습니다. 출근길 3초에 오늘 새로 나온 메뉴를 확인하고 찜하는 서비스를 만들었고, 확인되지 않은 정보는 만들지 않는다는 원칙을 지켰습니다. 수요와 수익모델은 아직 가설이고, 열 명 7일 실험으로 검증하겠습니다. 오른쪽 QR로 서비스 소개서에 들어오실 수 있습니다. 질문 받겠습니다.`,
  `질문이 있을 때 쓰는 자료입니다. 카페별로 어떤 근거로 신메뉴를 판단하는지 정리했습니다.`,
  `사용할 때 알아두면 좋은 점입니다. 가격과 재고는 다루지 않고, 새로 올라옴은 출시일이 있으면 그 날짜, 없으면 처음 발견한 날을 기준으로 합니다.`,
];

export default [
  Cover,
  Problem,
  Solution,
  DemoAlert,
  DemoDetail,
  Price,
  Data,
  Principle,
  Validation,
  Revenue,
  NextSteps,
  Closing,
  AppendixCafes,
  AppendixNotes,
] satisfies Page[];
