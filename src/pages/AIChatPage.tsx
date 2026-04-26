import { useState, useRef, useEffect } from 'react';
import { apiClient } from '../api/client';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export default function AIChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: '안녕하세요! LARS AI 어시스턴트입니다. 무엇을 도와드릴까요?\n\n예시: "오늘 PSI 부족 항목 알려줘", "LSGL6335X BOM 조회해줘"', timestamp: new Date() }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [voiceMode, setVoiceMode] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;

    const userMsg: Message = { role: 'user', content: text, timestamp: new Date() };
    const history = messages.slice(-10).map(m => ({ role: m.role, content: m.content }));
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await apiClient.post('/ai/chat', {
        message: text,
        history,
        voice_response: voiceMode,
      });

      const { text: responseText, audio_base64 } = res.data;
      setMessages(prev => [...prev, { role: 'assistant', content: responseText, timestamp: new Date() }]);

      // 음성 모드이고 오디오 데이터가 있으면 재생
      if (voiceMode && audio_base64) {
        const audioData = atob(audio_base64);
        const audioArray = new Uint8Array(audioData.length);
        for (let i = 0; i < audioData.length; i++) {
          audioArray[i] = audioData.charCodeAt(i);
        }
        const blob = new Blob([audioArray], { type: 'audio/mpeg' });
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.play();
        audio.onended = () => URL.revokeObjectURL(url);
      }
    } catch (err: any) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `오류가 발생했습니다: ${err.response?.data?.detail || '서버 연결을 확인해주세요.'}`,
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const formData = new FormData();
        formData.append('file', blob, 'recording.webm');

        try {
          const res = await apiClient.post('/ai/voice/transcribe', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
          await sendMessage(res.data.text);
        } catch {
          setMessages(prev => [...prev, { role: 'assistant', content: '음성 인식에 실패했습니다.', timestamp: new Date() }]);
        }
      };

      mediaRecorder.start();
      setRecording(true);
    } catch {
      alert('마이크 접근 권한이 필요합니다.');
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const formatTime = (d: Date) =>
    d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="flex flex-col h-full bg-gray-900 rounded-lg overflow-hidden">
      {/* 헤더 */}
      <div className="bg-gray-800 px-4 py-3 flex items-center justify-between border-b border-gray-700">
        <div>
          <h1 className="text-white font-bold">LARS AI 어시스턴트</h1>
          <p className="text-gray-400 text-xs">BOM·DP·PSI·Ticket 조회 및 관리</p>
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
          <input
            type="checkbox"
            checked={voiceMode}
            onChange={e => setVoiceMode(e.target.checked)}
            className="rounded"
          />
          음성 응답
        </label>
      </div>

      {/* 메시지 영역 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap ${
              msg.role === 'user'
                ? 'bg-blue-600 text-white rounded-br-sm'
                : 'bg-gray-700 text-gray-100 rounded-bl-sm'
            }`}>
              {msg.content}
              <div className={`text-xs mt-1 ${msg.role === 'user' ? 'text-blue-200' : 'text-gray-400'}`}>
                {formatTime(msg.timestamp)}
              </div>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-700 text-gray-300 rounded-2xl rounded-bl-sm px-4 py-3 text-sm">
              <span className="animate-pulse">답변 생성 중...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* 입력 영역 */}
      <div className="bg-gray-800 border-t border-gray-700 p-3 flex items-end gap-2">
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              sendMessage(input);
            }
          }}
          placeholder="메시지 입력 (Enter 전송, Shift+Enter 줄바꿈)"
          className="flex-1 bg-gray-700 text-white rounded-xl px-4 py-2 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-blue-500"
          rows={2}
          disabled={loading || recording}
        />
        {/* 마이크 버튼 */}
        <button
          onMouseDown={startRecording}
          onMouseUp={stopRecording}
          onTouchStart={startRecording}
          onTouchEnd={stopRecording}
          disabled={loading}
          className={`p-3 rounded-xl transition-all ${
            recording
              ? 'bg-red-600 animate-pulse text-white'
              : 'bg-gray-600 hover:bg-gray-500 text-gray-300'
          }`}
          title="누르고 있는 동안 녹음"
        >
          🎤
        </button>
        {/* 전송 버튼 */}
        <button
          onClick={() => sendMessage(input)}
          disabled={loading || !input.trim() || recording}
          className="px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-sm font-medium transition-colors"
        >
          전송
        </button>
      </div>
    </div>
  );
}
