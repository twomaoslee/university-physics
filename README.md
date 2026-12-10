# 大学物理 B（一）课程网站

学生入口：https://zimin.li/university-physics/

独立仓库：https://github.com/twomaoslee/university-physics

授课学期：2027 年上半年。大纲与日历原件仍为2026年参考文件。

当前为测试资源站，尚未启用，将于2027年春季学期正式启用。首页及分享摘要均注明此状态。

蓝白课程首页、章节介绍与筛选、课程安排、教材与考核信息、教学大纲与教学日历。

绪论及八个章节提供在线 HTML 课件，含原有课堂互动与内嵌演示。各章科普视频入口标示待发布。
课件 PDF、PPTX、课件正文搜索数据、练习及复习文件留在本地。

## 维护

```sh
python3 scripts/build.py
python3 scripts/check.py
```

只更新首页与网站样式时，运行 `python3 scripts/build.py --home-only`，复用已发布的资料快照，避免把本地课件的后续修订一并发布。

materials.json 是内容与发布范围的唯一清单。chapter 指向相邻 Quarto 课件目录里的已渲染 HTML，并记录科普视频状态。构建从已授权的 HTML 追踪其引用的公开资源，去除教师备注并保留课堂演示。document 仅有大纲和日历，source 路径相对上一级课程目录。

首页在 index.template.html 与 site.css；章节搜索只筛选介绍和关键词。reader.* 使用本地 PDF.js 5.4.449 显示两份教学文件，支持手机、跳页、缩放和当前文件搜索；保留 Mozilla、字体与 CMap/WASM 的许可证，不依赖外部 CDN。

生成目录 dist 连同构建源提交到课程仓库。material-state.json 维护教学文件摘要和更新时间。release-readiness.json 记录实际验收覆盖与摘要；代码或产物变化后更新相关验收，再推送 main，等待 Pages 完成并核对线上。

课程目录保留教材章号。大纲学时与日历周次分别标注来源。本站不含学生信息、考试材料、备课草稿或内部审查记录。
