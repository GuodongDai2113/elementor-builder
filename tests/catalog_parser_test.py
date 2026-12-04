"""验证静态 PHP 解析器不会混淆注释、嵌套数据、repeater 与原子推广控件。"""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from build_classic_catalog import calls, literal, tokenize


class CatalogParserTest(unittest.TestCase):
    """使用独立的小型 PHP 片段验证有损提取边界，不依赖本机 WordPress。"""

    def test_literals_and_unresolved_expressions(self):
        """只把可静态求值的字段当作值，其余保留表达式标记。"""
        text = "['url' => 'https://example.com/a', 'size' => 12, 'dynamic' => $options]"
        result = literal([token for token, _ in tokenize(text)])
        self.assertEqual(result["url"], "https://example.com/a")
        self.assertEqual(result["size"], 12)
        self.assertEqual(result["dynamic"], {"phpExpression": "$options"})

    def test_scopes_comments_and_exclusions(self):
        """区分重复行字段并剔除注释中的调用、面板提示和原子推广。"""
        text = """
        // $this->add_control('fake', ['type' => Controls_Manager::TEXT]);
        $repeater->add_control('required', [
            'type' => Controls_Manager::SWITCHER,
            'return_value' => 'true',
            'condition' => ['field_type!' => ['hidden', 'html']],
        ]);
        $this->add_responsive_control('size', ['type' => Controls_Manager::SELECT,
            'options' => ['' => __('Default'), '100' => __('Full')]]);
        $this->add_control('info', ['type' => Controls_Manager::RAW_HTML]);
        $this->add_control('atomic_form_v3_promotion', ['type' => 'promotion']);
        """
        result = list(calls(text))
        self.assertEqual(len(result), 2)
        self.assertEqual(result[0]["receiver"], "$repeater")
        self.assertEqual(result[0]["constraints"]["return_value"], "true")
        self.assertEqual(result[1]["optionKeys"], ["", "100"])
        self.assertTrue(result[1]["responsive"])


if __name__ == "__main__":
    unittest.main()
