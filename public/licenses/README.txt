What Saydone serves, and who made it
====================================

Speech model: Parakeet TDT_CTC 110M (English), by NVIDIA. License: CC-BY-4.0, https://creativecommons.org/licenses/by/4.0/
  Changes: exported to ONNX and made smaller (int8) by the sherpa-onnx project; split into four files here. Only the CTC part is used.
Language model: BGE-small-en-v1.5, by BAAI. MIT, see bge.txt. ONNX version by Xenova. The small sorting layer on top was trained for Saydone on invented sentences.
Engine: ONNX Runtime Web, by Microsoft. MIT, see onnxruntime.txt.
PDF: pdf-lib. MIT, see pdf-lib.txt.
Word lists: built from word-list and zxcvbn, both MIT, see word-list.txt and zxcvbn-word-lists.txt, plus trade words written for Saydone.
Fonts: Bricolage Grotesque and Atkinson Hyperlegible Next, SIL Open Font License, see the two font files.
Sample recordings: computer-made with Kokoro 82M v1.0, by hexgrad, Apache-2.0. The people and jobs are invented.
