# 大学物理 B（一）课程网站

学生入口：https://zimin.li/university-physics/

独立仓库：https://github.com/twomaoslee/university-physics

授课学期：2027 年上半年。大纲与日历原件仍为2026年参考文件。

蓝白课程首页、章节介绍与筛选、课程安排、教材与考核信息、教学大纲与教学日历。

教师明确要求暂不上传本地课件，后续制作 HTML 课件。当前九个章节均显示“HTML 课件待发布”，没有课件 PDF、PPTX、课件素材或课件正文搜索数据；练习和复习文件也留在本地。

## 维护

```sh
python3 scripts/build.py
python3 scripts/check.py
```

materials.json 是内容与发布范围的唯一清单。chapter 只包含章节介绍、关键词与待发布状态；document 当前仅有大纲和日历，source 路径相对上一级课程目录。将来发布 HTML 课件时，应按教师确认的范围扩展清单与资源打包，不得重新挂出旧课件 PDF。

首页在 index.template.html 与 site.css；章节搜索只筛选介绍和关键词。reader.* 使用本地 PDF.js 5.4.449 显示两份教学文件，支持手机、跳页、缩放和当前文件搜索；保留 Mozilla、字体与 CMap/WASM 的许可证，不依赖外部 CDN。

生成目录 dist 连同构建源提交到课程仓库。material-state.json 维护教学文件摘要和更新时间。release-readiness.json 记录实际验收覆盖与摘要；代码或产物变化后更新相关验收，再推送 main，等待 Pages 完成并核对线上。

课程目录保留教材章号。大纲学时与日历周次分别标注来源。本站不含学生信息、考试材料、备课草稿或内部审查记录。
