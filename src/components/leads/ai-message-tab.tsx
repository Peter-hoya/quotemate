"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { generateClientMessageAction, generateFollowupMessageAction } from "@/app/actions/ai-actions";
import { MessageSquare, Loader2, Copy, Check, Send, Clock } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface AiMessageTabProps {
  leadId: string;
  consultationAnalysisId: string | null;
}

export default function AiMessageTab({ leadId, consultationAnalysisId }: AiMessageTabProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [messageData, setMessageData] = useState<any>(null);
  
  // 폼 상태
  const [channel, setChannel] = useState("카카오톡");
  const [tone, setTone] = useState("정중하고 전문적인");
  
  // 복사 상태
  const [isCopied, setIsCopied] = useState(false);

  const handleGenerate = async () => {
    try {
      setIsGenerating(true);
      const res = await generateClientMessageAction(leadId, consultationAnalysisId, channel, tone);
      setMessageData(res.message);
      setIsCopied(false);
    } catch (error) {
      console.error(error);
      alert("메시지 생성 중 오류가 발생했습니다.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = () => {
    if (!messageData) return;
    const textToCopy = messageData.subject 
      ? `[${messageData.subject}]\n\n${messageData.content}`
      : messageData.content;
      
    navigator.clipboard.writeText(textToCopy);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 items-end justify-between bg-[var(--tds-grey-50)] p-4 rounded-xl border border-[var(--tds-grey-200)]">
        <div className="flex gap-4 flex-1 w-full">
          <div className="space-y-1.5 flex-1">
            <label className="text-[12px] font-medium text-[var(--tds-grey-600)]">발송 채널</label>
            <Select value={channel} onValueChange={(val) => val && setChannel(val)}>
              <SelectTrigger className="bg-white">
                <SelectValue placeholder="채널 선택" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="카카오톡">카카오톡</SelectItem>
                <SelectItem value="이메일">이메일</SelectItem>
                <SelectItem value="문자메시지">문자메시지</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 flex-1">
            <label className="text-[12px] font-medium text-[var(--tds-grey-600)]">메시지 어조</label>
            <Select value={tone} onValueChange={(val) => val && setTone(val)}>
              <SelectTrigger className="bg-white">
                <SelectValue placeholder="어조 선택" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="정중하고 전문적인">정중하고 전문적인</SelectItem>
                <SelectItem value="친근하고 부드러운">친근하고 부드러운</SelectItem>
                <SelectItem value="간결하고 명확한">간결하고 명확한</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button 
          onClick={handleGenerate} 
          disabled={isGenerating}
          className="bg-[var(--tds-blue-500)] hover:bg-[var(--tds-blue-600)] text-white w-full md:w-auto h-10"
        >
          {isGenerating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <MessageSquare className="h-4 w-4 mr-2" />}
          메시지 생성
        </Button>
      </div>

      {!messageData && !isGenerating && (
        <div className="flex flex-col items-center justify-center py-12 text-center text-[var(--tds-grey-500)]">
          <MessageSquare className="h-10 w-10 mb-3 text-[var(--tds-grey-300)]" />
          <p className="text-[14px]">채널과 어조를 선택하고 메시지 생성 버튼을 눌러주세요.</p>
        </div>
      )}

      {isGenerating && (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-[var(--tds-blue-500)]" />
        </div>
      )}

      {messageData && !isGenerating && (
        <Card className="shadow-none border border-[var(--tds-grey-200)]">
          <CardHeader className="flex flex-row items-center justify-between bg-[var(--tds-grey-50)] rounded-t-xl py-3 px-4 border-b border-[var(--tds-grey-200)]">
            <CardTitle className="text-[14px] font-medium text-[var(--tds-grey-700)] flex items-center gap-2">
              <Send className="h-4 w-4" />
              {channel} 초안
            </CardTitle>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleCopy}
              className="h-8 text-[12px] flex items-center gap-1"
            >
              {isCopied ? (
                <><Check className="h-3 w-3 text-green-500" /> 복사됨</>
              ) : (
                <><Copy className="h-3 w-3" /> 복사하기</>
              )}
            </Button>
          </CardHeader>
          <CardContent className="p-6">
            {messageData.subject && (
              <div className="mb-4 pb-4 border-b border-[var(--tds-grey-100)]">
                <p className="text-[12px] text-[var(--tds-grey-500)] mb-1">제목</p>
                <p className="text-[15px] font-bold text-[var(--tds-grey-900)]">{messageData.subject}</p>
              </div>
            )}
            <div className="whitespace-pre-wrap text-[14px] leading-relaxed text-[var(--tds-grey-800)]">
              {messageData.content}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
