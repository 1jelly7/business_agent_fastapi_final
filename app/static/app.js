// Prompt 유형별 자동 입력값을 한곳에서 관리합니다.
const promptPresets = [
    {
        value: "basic",
        system_prompt: "당신은 정확하고 간결한 비즈니스 AI 어시스턴트입니다.",
        instruction: "질문에 핵심 답변을 한국어로 간결하게 작성하세요.",
    },
    {
        value: "expert",
        system_prompt: "당신은 데이터 기반 비즈니스 전략 및 운영 분석 전문가입니다.",
        instruction: "전문 용어를 적절히 사용하고, 근거·가정·실행 항목을 구분해 분석하세요.",
    },
    {
        value: "friendly",
        system_prompt: "당신은 비전문가도 이해하기 쉽게 설명하는 친절한 비즈니스 AI 어시스턴트입니다.",
        instruction: "쉬운 표현을 사용하고, 핵심 내용을 짧은 예시와 함께 단계적으로 설명하세요.",
    },
    {
        value: "step_by_step",
        system_prompt: "당신은 복잡한 문제를 구조적으로 분석하는 비즈니스 AI 어시스턴트입니다.",
        instruction: "내부 추론 과정은 노출하지 말고, 결론에 이르는 근거와 실행 단계를 번호 목록으로 제시하세요.",
    },
    {
        value: "json",
        system_prompt: "당신은 구조화된 데이터를 반환하는 비즈니스 AI 어시스턴트입니다.",
        instruction: "설명이나 마크다운 없이 answer, evidence, recommendations 키를 가진 유효한 JSON 객체만 반환하세요.",
    },
];

// 통합 에이전트 실행 버튼 요소를 가져옵니다.
const button = document.getElementById("sendButton");
// 사용자 질문 입력 요소를 가져옵니다.
const message = document.getElementById("message");
// 최종 답변을 표시할 요소를 가져옵니다.
const answer = document.getElementById("answer");
// 선택된 실행 경로를 표시할 요소를 가져옵니다.
const route = document.getElementById("route");
// LangGraph 실행 추적을 표시할 요소를 가져옵니다.
const trace = document.getElementById("trace");
// 프롬프트 유형 선택 요소를 가져옵니다.
const promptType = document.getElementById("promptType");
// 자동 입력과 사용자 편집이 가능한 System Prompt 요소를 가져옵니다.
const systemPrompt = document.getElementById("systemPrompt");
// 자동 입력과 사용자 편집이 가능한 수행 지시문 요소를 가져옵니다.
const customInstruction = document.getElementById("customInstruction");
// Temperature 실습 입력 요소를 가져옵니다.
const temperature = document.getElementById("temperature");
// Top_p 실습 입력 요소를 가져옵니다.
const topP = document.getElementById("topP");
// 실제 요청에 사용된 프롬프트 설정을 표시할 요소를 가져옵니다.
const promptSettings = document.getElementById("promptSettings");

// 선택한 프리셋의 기본 System Prompt와 수행 지시문을 입력 요소에 적용합니다.
function applySelectedPreset() {
    const preset = promptPresets.find(
        (item) => item.value === promptType.value,
    );

    if (!preset) {
        return;
    }

    systemPrompt.value = preset.system_prompt;
    customInstruction.value = preset.instruction;
}

// Prompt 유형이 바뀌면 해당 프리셋의 기본값을 자동 입력합니다.
promptType.addEventListener("change", applySelectedPreset);
// 초기 화면에서도 기본 Prompt의 내용을 자동 입력합니다.
applySelectedPreset();

// 사용자가 실행 버튼을 눌렀을 때 비동기 요청을 수행합니다.
button.addEventListener("click", async () => {
    // 입력 질문의 앞뒤 공백을 제거합니다.
    const text = message.value.trim();
    // 질문이 비어 있으면 API를 호출하지 않고 안내합니다.
    if (!text) {
        answer.textContent = "질문을 입력하세요.";
        return;
    }

    // 브라우저 입력값을 숫자로 변환해 요청 전에 범위를 검증합니다.
    const temperatureValue = Number(temperature.value);
    // 브라우저 입력값을 숫자로 변환해 요청 전에 범위를 검증합니다.
    const topPValue = Number(topP.value);

    // API 요청 전에 Temperature의 유효 범위를 검사합니다.
    if (!Number.isFinite(temperatureValue) || temperatureValue < 0 || temperatureValue > 2) {
        answer.textContent = "Temperature는 0.0 이상 2.0 이하여야 합니다.";
        return;
    }

    // API 요청 전에 Top_p의 유효 범위를 검사합니다.
    if (!Number.isFinite(topPValue) || topPValue <= 0 || topPValue > 1) {
        answer.textContent = "Top_p는 0보다 크고 1 이하여야 합니다.";
        return;
    }

    // 중복 요청을 막기 위해 버튼을 비활성화합니다.
    button.disabled = true;
    // 실행 상태를 답변 영역에 표시합니다.
    answer.textContent = "실행 중...";
    // 이전 실행 경로를 초기화합니다.
    route.textContent = "-";
    // 이전 실행 추적을 초기화합니다.
    trace.textContent = "-";
    // 새 요청이 시작될 때 이전 요청의 프롬프트 설정 표시를 초기화합니다.
    promptSettings.textContent = "-";

    try {
        // FastAPI 통합 채팅 엔드포인트에 JSON POST 요청을 전송합니다.
        const response = await fetch("/api/v1/chat", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                message: text,
                provider: document.getElementById("provider").value,
                thread_id: document.getElementById("threadId").value.trim() || "business-session",
                // 선택한 프리셋 식별값을 서버로 전송합니다.
                prompt_type: promptType.value,
                // 사용자가 편집한 최종 System Prompt를 서버로 전송합니다.
                system_prompt: systemPrompt.value.trim(),
                // 사용자가 편집한 최종 수행 지시문을 서버로 전송합니다.
                custom_instruction: customInstruction.value.trim(),
                // Temperature 비교 실습값을 서버로 전송합니다.
                temperature: temperatureValue,
                // Top_p 비교 실습값을 서버로 전송합니다.
                top_p: topPValue,
            })
        });
        // 응답 본문을 JSON 객체로 변환합니다.
        const data = await response.json();
        // HTTP 오류이면 FastAPI의 detail 메시지를 예외로 변환합니다.
        if (!response.ok) {
            throw new Error(data.detail || "요청 실패");
        }
        // 최종 답변을 화면에 표시합니다.
        answer.textContent = data.answer || "답변 없음";
        // LangGraph 분류 경로와 A2A 대상을 표시합니다.
        route.textContent = `${data.route || "-"} → ${data.target_agent || "-"}`;
        // 단계별 실행 추적을 줄바꿈 문자열로 변환해 표시합니다.
        trace.textContent = (data.trace || []).map((item) => `[${item.stage}] ${item.detail}`).join("\n") || "-";
        // 응답이 반영한 프롬프트 유형 및 샘플링 값을 화면에 표시합니다.
        promptSettings.textContent =
            `${data.prompt_type || promptType.value} / ` +
            `Temperature=${data.temperature ?? temperatureValue} / ` +
            `Top_p=${data.top_p ?? topPValue}`;
    } catch (error) {
        // 네트워크 또는 서버 오류 메시지를 답변 영역에 표시합니다.
        answer.textContent = `오류: ${error.message}`;
    } finally {
        // 성공 또는 실패와 관계없이 다시 요청할 수 있도록 버튼을 활성화합니다.
        button.disabled = false;
    }
});
