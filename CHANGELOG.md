# Changelog

本文件记录了 Exchange Rate SDK 的所有重要变更。

## [1.1.0] - 2026-01-24

### 优化
- ⚡️ **大幅缩减缓存体积**：现在仅存储必要的汇率数据（base, date, rates），排除了 API 返回的冗余信息。

## [1.0.0] - 2026-01-09

### 新增
- 🎉 首次正式发布
- ✨ `getRate(from, to)` - 获取两种货币之间的汇率
- ✨ `getRates(base)` - 获取某货币对所有其他货币的汇率
- ✨ `convert(amount, from, to)` - 货币金额转换
- ✨ `getCurrencies()` - 获取所有支持的货币列表
- ✨ `getCurrency(code)` - 获取单个货币的详细信息
- ✨ `searchCurrency(query)` - 搜索货币
- ✨ `setCacheTTL(ttl)` - 动态设置缓存过期时间
- 🔄 内置请求重试机制，支持指数退避
- 💾 智能缓存系统，减少重复请求
- 📚 完整的 TypeScript 类型定义
- 🎮 交互式 Playground 演示页面

### 技术特性
- 支持 ESM 和 CommonJS 双模块格式
- 零运行时依赖
- 完整的错误处理和类型安全
- 可配置的超时、重试和缓存策略


格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.0.0/)，
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。