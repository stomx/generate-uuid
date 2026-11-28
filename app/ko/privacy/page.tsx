import type { Metadata } from 'next';
import { createAlternateLinks } from '@/lib/i18n';
import { PolicyBody, PolicyLink, PolicySection } from '@/components/common/PrivacyPolicy';

export const metadata: Metadata = {
  title: '개인정보 처리방침 | UUID Generator',
  description: 'uuid.stomx.net 개인정보 처리방침 - 정보 처리, 쿠키, 제3자 서비스 안내',
  alternates: createAlternateLinks('ko', '/privacy/'),
};

export default function PrivacyPage() {
  return (
    <PolicyBody updated="최종 업데이트: 2026년 11월 29일">
      <p className="mb-6">
        본 개인정보 처리방침은 uuid.stomx.net(이하 &quot;본 사이트&quot;)에서 수집하는 정보와 그 활용 방법을 안내합니다.
      </p>

      <PolicySection title="1. 수집하는 정보">
        <p>
          본 사이트는 이름, 이메일, 계정 등 이용자를 식별할 수 있는 정보를 입력받지 않습니다. 생성·검증·파싱하는 UUID는
          브라우저 안에서 처리되며 본 사이트의 서버로 전송되지 않습니다. 검증·파싱 히스토리는 현재 브라우저 탭(sessionStorage)에,
          테마와 쿠키 선택은 현재 브라우저(localStorage)에 저장됩니다.
        </p>
        <p>다만, 아래 제3자 서비스를 통해 다음 정보가 자동으로 수집될 수 있습니다.</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>페이지 조회 기록 및 방문 시간</li>
          <li>사용 기기 및 브라우저 정보</li>
          <li>유입 경로 (검색엔진, 소셜 미디어 등)</li>
          <li>대략적인 지역 정보 (IP 기반)</li>
        </ul>
      </PolicySection>

      <PolicySection title="2. 제3자 서비스">
        <p>
          <strong className="text-text-primary">Google Analytics 4</strong> - 웹사이트 트래픽 분석에 사용됩니다.{' '}
          <PolicyLink href="https://policies.google.com/privacy">Google 개인정보 처리방침</PolicyLink>
        </p>
        <p>
          <strong className="text-text-primary">Google Tag Manager</strong> - 분석 태그를 관리합니다. GTM 자체는 데이터를
          수집하지 않습니다.
        </p>
        <p>
          <strong className="text-text-primary">Google AdSense</strong> - 쿠키를 사용하여 이전 방문 기록 및 관심사를
          기반으로 광고를 표시할 수 있습니다.{' '}
          <PolicyLink href="https://policies.google.com/technologies/ads">Google 광고 정책</PolicyLink>
        </p>
        <p>
          <strong className="text-text-primary">Microsoft Clarity</strong> - 사용자 경험 개선을 위해 클릭, 스크롤, 화면
          내용 등을 분석하며 세션 리플레이 기능으로 페이지 이용 흐름을 재현합니다. Clarity의 마스킹 설정으로 가려진 글자는
          기록되지 않습니다.{' '}
          <PolicyLink href="https://privacy.microsoft.com/privacystatement">Microsoft 개인정보 처리방침</PolicyLink>
        </p>
      </PolicySection>

      <PolicySection title="3. 쿠키 사용">
        <p>분석·광고 쿠키는 방문 지역에 따라 다음과 같이 적용됩니다.</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong className="text-text-primary">유럽경제지역(EEA)·영국·스위스</strong>: 쿠키 배너에서 &quot;모두 허용&quot;을
            선택하기 전에는 분석·광고 쿠키를 사용하지 않습니다.
          </li>
          <li>
            <strong className="text-text-primary">그 밖의 지역</strong>: 처음 방문할 때부터 분석·광고 쿠키를 사용합니다.
            &quot;필수만 허용&quot;을 선택하면 그때부터 분석·광고 쿠키를 사용하지 않고 광고 요청도 보내지 않습니다. 본 사이트에
            생긴 분석·광고 쿠키는 선택 즉시 삭제합니다.
          </li>
        </ul>
        <p>
          선택은 이 브라우저에 저장되며 페이지 아래의 &quot;쿠키 설정&quot;에서 언제든 바꿀 수 있습니다. 쿠키를 허용하지 않아도
          Google Analytics는 쿠키 없이 페이지 조회 같은 기본 정보를 전송할 수 있습니다. Google·Microsoft 등 다른 도메인이
          저장한 쿠키는 브라우저 설정에서 삭제할 수 있고,{' '}
          <PolicyLink href="https://adssettings.google.com">Google 광고 설정</PolicyLink>에서 맞춤 광고를 끌 수 있습니다.
        </p>
      </PolicySection>

      <PolicySection title="4. 데이터 보유 기간">
        <p>
          본 사이트가 서버에 직접 보유하는 개인정보는 없습니다. 제3자 서비스를 통해 수집된 데이터의 보유 기간은 해당 서비스의
          정책에 따릅니다.
        </p>
      </PolicySection>

      <PolicySection title="5. 이용자의 권리와 문의">
        <p>
          이용자는 &quot;쿠키 설정&quot;에서 분석·광고 쿠키 선택을 바꾸고, 브라우저 설정으로 쿠키를 관리·삭제하고, Google 광고
          설정에서 맞춤 광고를 끌 수 있습니다. 데이터 관련 문의는{' '}
          <PolicyLink href="https://stomx.net/contact">stomx.net/contact</PolicyLink>로 보내 주세요.
        </p>
      </PolicySection>

      <PolicySection title="6. 방침 변경">
        <p>본 개인정보 처리방침은 변경될 수 있으며, 변경 시 이 페이지의 내용과 최종 업데이트 날짜를 갱신합니다.</p>
      </PolicySection>
    </PolicyBody>
  );
}
