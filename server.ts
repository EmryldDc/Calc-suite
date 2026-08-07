import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  // API Route: AI Structural Analysis & Code Compliance Review via Gemini
  app.post('/api/gemini/analyze', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(400).json({
          error: 'GEMINI_API_KEY environment variable is missing. Configure it in Secrets.',
        });
      }

      const { config, result, selectedSection } = req.body;

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const prompt = `
You are an expert Structural Civil Engineer auditing a beam design calculation.
Analyze the following beam parameters and structural analysis results:

Beam Configuration:
- Length: ${config.length} m
- Support Type: ${config.supportType}
- Point Loads: ${JSON.stringify(config.pointLoads)}
- Uniformly Distributed Loads (UDLs): ${JSON.stringify(config.udls)}
- Selected Section Profile: ${selectedSection ? selectedSection.name : 'Default Rectangular 200x400mm'}

Calculated Analysis Results:
- Reaction Ra: ${result.reactions?.Ra?.toFixed(2) ?? 0} kN
- Reaction Rb: ${result.reactions?.Rb?.toFixed(2) ?? 0} kN
- Reaction Ma: ${result.reactions?.Ma ? result.reactions.Ma.toFixed(2) : 0} kN·m
- Max Shear Force V_max: ${(result.maxShear?.value ?? result.maxShearAbs?.value ?? 0).toFixed(2)} kN at x=${(result.maxShear?.location ?? result.maxShearAbs?.location ?? 0).toFixed(2)} m
- Max Bending Moment M_max: ${(result.maxMoment?.value ?? result.maxMomentAbs?.value ?? 0).toFixed(2)} kN·m at x=${(result.maxMoment?.location ?? result.maxMomentAbs?.location ?? 0).toFixed(2)} m
- Max Estimated Deflection δ_max: ${result.maxDeflection ? result.maxDeflection.value.toFixed(2) : 0} mm at x=${result.maxDeflection ? result.maxDeflection.location.toFixed(2) : 0} m
- Zero Shear Points: ${result.zeroShearPoints ? result.zeroShearPoints.join(', ') : ''} m

Perform a thorough structural design audit according to AISC 360 / Eurocode 3 standards:
1. Provide a concise executive safety summary (Pass/Warning/Fail status & governing failure mode).
2. Evaluate section adequacy (Flexural Bending stress vs Fy, Shear stress vs 0.6Fy, and Deflection limit L/360).
3. Recommend 3 standard steel profile alternatives (e.g. W-shapes or IPE profiles) optimized for weight and strength.
4. List 3 key practical engineering recommendations (e.g. lateral torsional buckling stiffeners, web shear reinforcement, support detailing).
`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt,
        config: {
          systemInstruction: 'You are a senior licensed structural engineer providing structured engineering advice.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              safetyStatus: {
                type: Type.STRING,
                description: 'PASS, WARNING, or CRITICAL_DEFECT',
              },
              summaryTitle: { type: Type.STRING },
              governingMode: { type: Type.STRING },
              bendingStressCheck: { type: Type.STRING },
              shearStressCheck: { type: Type.STRING },
              deflectionCheck: { type: Type.STRING },
              recommendedSections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    designation: { type: Type.STRING },
                    weightKgM: { type: Type.NUMBER },
                    flexuralCapacityKnM: { type: Type.NUMBER },
                    reason: { type: Type.STRING },
                  },
                },
              },
              engineeringRecommendations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['safetyStatus', 'summaryTitle', 'governingMode', 'bendingStressCheck', 'shearStressCheck', 'deflectionCheck', 'recommendedSections', 'engineeringRecommendations'],
          },
        },
      });

      const responseText = response.text || '{}';
      const parsedData = JSON.parse(responseText);

      res.json({ success: true, data: parsedData });
    } catch (err: any) {
      console.error('Error calling Gemini API:', err);
      res.status(500).json({ error: err.message || 'Failed to complete AI structural review' });
    }
  });

  // API Route: AI Natural Language & Camera Image Structural Engineering Problem Solver
  app.post('/api/gemini/solve-question', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(400).json({
          error: 'GEMINI_API_KEY environment variable is missing. Configure it in Secrets.',
        });
      }

      const { questionText, imageBase64, imageMimeType } = req.body;
      if ((!questionText || typeof questionText !== 'string') && !imageBase64) {
        return res.status(400).json({ error: 'Please provide a valid question text or snap an image of the structural problem.' });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const prompt = `
You are a licensed senior structural civil engineer and exam problem solver.
${
  imageBase64
    ? 'The user has captured/uploaded an image of a structural engineering problem (textbook question, handwritten problem, or diagram). Analyze the image carefully.'
    : ''
}
${
  questionText ? `User optional text description / context: "${questionText}"` : ''
}

Your task is to:
1. Parse the structural model into numerical parameters suitable for 2D/3D statics simulation.
   - Extract span length (in meters). Default to 6 if unspecified.
   - Extract support type: 'simply-supported' or 'cantilever'.
   - Extract all point loads (magnitude in kN, position x from left support in meters).
   - Extract all UDLs (magnitude in kN/m, startPos in m, endPos in m).
   - Infer structural member type: 'beam' or 'column'.
   - Determine load safety combination if mentioned ('uls-eurocode', 'uls-lrfd', 'sls-unfactored').

2. Provide a rigorous, step-by-step mathematical derivation solving support reactions, shear force distribution V(x), bending moment distribution M(x), peak shear/moment values, and deflection behavior.

Return a JSON object adhering strictly to the schema.
`;

      const contents: any[] = [prompt];

      if (imageBase64 && typeof imageBase64 === 'string') {
        // Strip data url header if present
        const cleanData = imageBase64.replace(/^data:image\/\w+;base64,/, '');
        contents.push({
          inlineData: {
            mimeType: imageMimeType || 'image/jpeg',
            data: cleanData,
          },
        });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents,
        config: {
          systemInstruction: 'You are an AI civil engineering expert specializing in parsing structural problems from text and camera images and generating step-by-step mathematical solutions.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              problemTitle: { type: Type.STRING },
              memberType: { type: Type.STRING, description: 'beam or column' },
              length: { type: Type.NUMBER },
              supportType: { type: Type.STRING, description: 'simply-supported or cantilever' },
              pointLoads: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    magnitude: { type: Type.NUMBER },
                    position: { type: Type.NUMBER },
                    loadType: { type: Type.STRING, description: 'live or dead' },
                  },
                  required: ['magnitude', 'position'],
                },
              },
              udls: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    magnitude: { type: Type.NUMBER },
                    startPos: { type: Type.NUMBER },
                    endPos: { type: Type.NUMBER },
                    loadType: { type: Type.STRING, description: 'live or dead' },
                  },
                  required: ['magnitude', 'startPos', 'endPos'],
                },
              },
              combinationMode: { type: Type.STRING, description: 'sls-unfactored, uls-eurocode, or uls-lrfd' },
              stepByStepSolution: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Ordered list of mathematical derivation steps (Reactions, SFD equations, BMD equations, Max Moment, Deflection)',
              },
              finalAnswerSummary: { type: Type.STRING },
            },
            required: ['problemTitle', 'memberType', 'length', 'supportType', 'pointLoads', 'udls', 'stepByStepSolution', 'finalAnswerSummary'],
          },
        },
      });

      const responseText = response.text || '{}';
      const parsedData = JSON.parse(responseText);

      res.json({ success: true, data: parsedData });
    } catch (err: any) {
      console.error('Error in solve-question endpoint:', err);
      res.status(500).json({ error: err.message || 'Failed to solve question with AI' });
    }
  });

  // API Route: AI Civil & Structural Engineering Chatbot Assistant
  app.post('/api/gemini/chat', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(400).json({
          error: 'GEMINI_API_KEY environment variable is missing. Configure it in Secrets.',
        });
      }

      const { messages, currentBeamConfig, currentAnalysisResult, imageBase64, imageMimeType } = req.body;
      if (!messages || !Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Messages array is required.' });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      // Construct system instruction with engineering persona and active beam context
      let contextHeader = `You are "StructuralAI", an expert Civil & Structural Engineering Assistant and Exam Tutor.
You provide clear, mathematically sound, and practical civil engineering explanations based on AISC 360, Eurocode 3 (EN 1993), Eurocode 2 (EN 1992), and standard structural mechanics.
Use clean Markdown formatting, formulas (e.g. M = qL^2 / 8, V = qL / 2, sigma = M/Z), bold key terms, and bullet points where helpful.
Stay encouraging, highly technical yet accessible, and precise.`;

      if (currentBeamConfig) {
        contextHeader += `\n\n--- ACTIVE BEAM CONTEXT IN WORKSPACE ---
- Span Length: ${currentBeamConfig.length} m
- Support Type: ${currentBeamConfig.supportType}
- Point Loads: ${JSON.stringify(currentBeamConfig.pointLoads || [])}
- Uniformly Distributed Loads (UDLs): ${JSON.stringify(currentBeamConfig.udls || [])}`;
      }

      if (currentAnalysisResult) {
        contextHeader += `\n- Calculated Max Shear Force V_max: ${(currentAnalysisResult.maxShear?.value ?? currentAnalysisResult.maxShearAbs?.value ?? 0).toFixed(2)} kN
- Calculated Max Bending Moment M_max: ${(currentAnalysisResult.maxMoment?.value ?? currentAnalysisResult.maxMomentAbs?.value ?? 0).toFixed(2)} kN·m
- Calculated Support Reactions: Ra = ${(currentAnalysisResult.reactions?.Ra ?? 0).toFixed(2)} kN, Rb = ${(currentAnalysisResult.reactions?.Rb ?? 0).toFixed(2)} kN
- Estimated Max Deflection: ${(currentAnalysisResult.maxDeflection?.value ?? 0).toFixed(2)} mm`;
      }

      // Convert conversation history into contents array for Gemini
      const formattedContents: any[] = [];
      
      // Include past turns as context
      for (let i = 0; i < messages.length; i++) {
        const msg = messages[i];
        const isLastMsg = i === messages.length - 1;
        
        if (isLastMsg && imageBase64 && typeof imageBase64 === 'string') {
          const cleanData = imageBase64.replace(/^data:image\/\w+;base64,/, '');
          formattedContents.push({
            role: msg.role === 'user' ? 'user' : 'model',
            parts: [
              { text: msg.text },
              {
                inlineData: {
                  mimeType: imageMimeType || 'image/jpeg',
                  data: cleanData,
                },
              },
            ],
          });
        } else {
          formattedContents.push({
            role: msg.role === 'user' ? 'user' : 'model',
            parts: [{ text: msg.text }],
          });
        }
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: formattedContents,
        config: {
          systemInstruction: contextHeader,
          temperature: 0.7,
        },
      });

      const replyText = response.text || 'I apologize, but I could not generate an answer at this time.';

      res.json({ success: true, reply: replyText });
    } catch (err: any) {
      console.error('Error in chat endpoint:', err);
      res.status(500).json({ error: err.message || 'Failed to generate response from AI Chatbot' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
