"""Writes the taught model as a small ONNX file (8-bit weights).   python3 train/export.py <out folder>/marker.pt model.bin <samples.jsonl> <bge folder> <names.json>"""
import sys, torch, tempfile, os
args = sys.argv[1:]
sys.argv = ["train.py", *args[2:5], tempfile.mkdtemp()]
import train as T
from onnxruntime.quantization import quantize_dynamic, QuantType
m = T.Marker(); m.load_state_dict(torch.load(args[0])); m.eval()
ids = torch.randint(1000, 2000, (1, 40)); one = torch.ones_like(ids); f = tempfile.mktemp(suffix=".onnx")
n = torch.export.Dim("n", min=3, max=512)
torch.onnx.export(m, (ids, one, one * 0), f, input_names=["ids", "mask", "kinds"], output_names=["marks"], dynamic_shapes=({1: n}, {1: n}, {1: n}), dynamo=True, external_data=False)
quantize_dynamic(f, args[1], weight_type=QuantType.QInt8, per_channel=True, extra_options={"MatMulConstBOnly": True})
import onnxruntime as ort, numpy as np
a = ort.InferenceSession(args[1]); x = torch.randint(1000, 2000, (1, 90))
y = a.run(None, {"ids": x.numpy(), "mask": np.ones((1, 90), np.int64), "kinds": np.zeros((1, 90), np.int64)})[0]; z = m(x, torch.ones_like(x), x * 0).detach().numpy()
print("size MB", os.path.getsize(args[1]) / 1e6, "difference", abs(y - z).mean(), "same choice", (y[..., :16].argmax(-1) == z[..., :16].argmax(-1)).mean())
