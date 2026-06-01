import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { parseFileToLeadData } from "@/lib/openai/ai-service";
import openai from "@/lib/openai/client";

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "파일이 첨부되지 않았습니다." }, { status: 400 });
    }

    const fileType = file.type;
    let extractedText = "";

    // 오디오 파일인 경우 Whisper API를 사용하여 텍스트 추출
    if (fileType.startsWith("audio/") || fileType.includes("mp4") || fileType.includes("mpeg") || fileType.includes("wav") || fileType.includes("m4a")) {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      
      // File 객체를 생성하여 OpenAI API에 전달
      const audioFile = new File([buffer], file.name, { type: file.type });
      
      const transcription = await openai.audio.transcriptions.create({
        file: audioFile,
        model: "whisper-1",
        language: "ko",
      });
      
      extractedText = transcription.text;
    } 
    // 텍스트 파일인 경우 직접 읽기
    else if (fileType.startsWith("text/") || fileType === "application/json" || file.name.endsWith(".txt") || file.name.endsWith(".md") || file.name.endsWith(".csv")) {
      extractedText = await file.text();
    } 
    else {
      return NextResponse.json({ error: "지원하지 않는 파일 형식입니다. (음성 파일 또는 텍스트 파일만 가능)" }, { status: 400 });
    }

    if (!extractedText || extractedText.trim() === "") {
      return NextResponse.json({ error: "파일에서 텍스트를 추출할 수 없거나 내용이 비어 있습니다." }, { status: 400 });
    }

    // AI 파싱
    const parsedData = await parseFileToLeadData(extractedText);

    return NextResponse.json({ data: parsedData });
  } catch (error: any) {
    console.error("Parse file error:", error);
    return NextResponse.json(
      { error: error.message || "파일 분석 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
