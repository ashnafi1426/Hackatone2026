<?php

namespace App\Helpers;

class ExcelGeneratorProper
{
    /**
     * Generate a proper Excel file (XLSX) using simple XML
     */
    public static function generate($title, $headers, $data, $summary = null)
    {
        $tempDir = sys_get_temp_dir() . '/excel_' . uniqid();
        
        // Create directory structure
        @mkdir($tempDir);
        @mkdir($tempDir . '/_rels');
        @mkdir($tempDir . '/xl');
        @mkdir($tempDir . '/xl/_rels');
        @mkdir($tempDir . '/xl/worksheets');
        @mkdir($tempDir . '/xl/theme');
        @mkdir($tempDir . '/docProps');

        try {
            // Create [Content_Types].xml
            $contentTypes = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
<Override PartName="/xl/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
</Types>';
            file_put_contents($tempDir . '/[Content_Types].xml', $contentTypes);

            // Create .rels
            $rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>';
            file_put_contents($tempDir . '/_rels/.rels', $rels);

            // Create workbook.xml.rels
            $workbookRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>
<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>';
            file_put_contents($tempDir . '/xl/_rels/workbook.xml.rels', $workbookRels);

            // Create workbook.xml
            $workbook = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<workbookPr date1904="false"/>
<sheets>
<sheet name="Report" sheetId="1" r:id="rId1"/>
</sheets>
</workbook>';
            file_put_contents($tempDir . '/xl/workbook.xml', $workbook);

            // Create styles.xml
            $styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="3">
<font><sz val="11"/><color theme="1"/><name val="Calibri"/><family val="2"/></font>
<font><b/><sz val="11"/><color theme="1"/><name val="Calibri"/><family val="2"/></font>
<font><b/><sz val="12"/><color theme="1"/><name val="Calibri"/><family val="2"/></font>
</fonts>
<fills count="3">
<fill><patternFill patternType="none"/></fill>
<fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgClr theme="5"/><bgClr indexed="64"/></patternFill></fill>
</fills>
<borders count="2">
<border><left/><right/><top/><bottom/><diagonal/></border>
<border><left style="thin"><color auto="1"/></left><right style="thin"><color auto="1"/></right><top style="thin"><color auto="1"/></top><bottom style="thin"><color auto="1"/></bottom></border>
</borders>
<cellStyleXfs count="1">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
</cellStyleXfs>
<cellXfs count="4">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0"/>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0"/>
</cellXfs>
</styleSheet>';
            file_put_contents($tempDir . '/xl/styles.xml', $styles);

            // Create sheet1.xml with data
            $sheet = self::generateSheet($title, $headers, $data, $summary);
            file_put_contents($tempDir . '/xl/worksheets/sheet1.xml', $sheet);

            // Create core.xml
            $core = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<dc:creator>Report System</dc:creator>
<cp:lastModifiedBy>Report System</cp:lastModifiedBy>
<dcterms:created xsi:type="dcterms:W3CDTF">' . now()->toIso8601String() . '</dcterms:created>
<dcterms:modified xsi:type="dcterms:W3CDTF">' . now()->toIso8601String() . '</dcterms:modified>
</cp:coreProperties>';
            file_put_contents($tempDir . '/docProps/core.xml', $core);

            // Create theme1.xml
            $theme = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Office Theme">
<a:themeElements>
<a:clrScheme name="Office">
<a:dk1><a:srgbClr val="000000"/></a:dk1>
<a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
<a:dk2><a:srgbClr val="1F497D"/></a:dk2>
<a:lt2><a:srgbClr val="EBEBEB"/></a:lt2>
<a:accent1><a:srgbClr val="4472C4"/></a:accent1>
<a:accent2><a:srgbClr val="ED7D31"/></a:accent2>
<a:accent3><a:srgbClr val="A5A5A5"/></a:accent3>
<a:accent4><a:srgbClr val="FFC000"/></a:accent4>
<a:accent5><a:srgbClr val="5B9BD5"/></a:accent5>
<a:accent6><a:srgbClr val="70AD47"/></a:accent6>
<a:hyperlink><a:srgbClr val="0563C1"/></a:hyperlink>
<a:folHyperlink><a:srgbClr val="954F72"/></a:folHyperlink>
</a:clrScheme>
<a:fontScheme name="Office">
<a:majorFont><a:latin typeface="Calibri Light"/></a:majorFont>
<a:minorFont><a:latin typeface="Calibri"/></a:minorFont>
</a:fontScheme>
<a:fmtScheme name="Office">
<a:fillStyleLst>
<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
<a:gradFill rotWithShape="1"><a:gsLst><a:gs pos="0"><a:schemeClr val="phClr"/></a:gs><a:gs pos="100000"><a:schemeClr val="phClr"/></a:gs></a:gsLst></a:gradFill>
<a:pattFill prst="ltDnDiag"><a:fgClr><a:schemeClr val="phClr"/></a:fgClr><a:bgClr><a:schemeClr val="phClr"/></a:bgClr></a:pattFill>
</a:fillStyleLst>
<a:lnStyleLst>
<a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>
<a:ln w="25400"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>
<a:ln w="38100"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>
</a:lnStyleLst>
<a:effectStyleLst>
<a:effectLst/>
<a:effectLst/>
<a:effectLst/>
</a:effectStyleLst>
<a:bgFillStyleLst>
<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
</a:bgFillStyleLst>
</a:fmtScheme>
</a:themeElements>
</a:theme>';
            file_put_contents($tempDir . '/xl/theme/theme1.xml', $theme);

            // Create ZIP file using native PHP
            $zipPath = sys_get_temp_dir() . '/excel_' . uniqid() . '.xlsx';
            self::createZip($tempDir, $zipPath);

            // Read the ZIP file
            $content = file_get_contents($zipPath);

            // Clean up
            self::deleteDirectory($tempDir);
            @unlink($zipPath);

            return $content;
        } catch (\Exception $e) {
            self::deleteDirectory($tempDir);
            throw $e;
        }
    }

    private static function generateSheet($title, $headers, $data, $summary = null)
    {
        $xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetData>';

        $row = 1;

        // Add title
        $xml .= '<row r="' . $row . '"><c r="A' . $row . '" s="2"><v>' . htmlspecialchars($title) . '</v></c></row>';
        $row++;

        // Add summary if provided
        if ($summary) {
            foreach ($summary as $key => $value) {
                $xml .= '<row r="' . $row . '"><c r="A' . $row . '"><v>' . htmlspecialchars($key) . '</v></c><c r="B' . $row . '"><v>' . htmlspecialchars($value) . '</v></c></row>';
                $row++;
            }
            $row++; // Empty row
        }

        // Add headers
        $xml .= '<row r="' . $row . '">';
        foreach ($headers as $col => $header) {
            $colLetter = self::getColumnLetter($col);
            $xml .= '<c r="' . $colLetter . $row . '" s="2"><v>' . htmlspecialchars($header) . '</v></c>';
        }
        $xml .= '</row>';
        $row++;

        // Add data rows
        foreach ($data as $rowData) {
            $xml .= '<row r="' . $row . '">';
            foreach ($rowData as $col => $value) {
                $colLetter = self::getColumnLetter($col);
                $value = htmlspecialchars($value);
                $xml .= '<c r="' . $colLetter . $row . '" s="3"><v>' . $value . '</v></c>';
            }
            $xml .= '</row>';
            $row++;
        }

        $xml .= '</sheetData></worksheet>';

        return $xml;
    }

    private static function getColumnLetter($index)
    {
        $letter = '';
        $index++;
        while ($index > 0) {
            $index--;
            $letter = chr(65 + ($index % 26)) . $letter;
            $index = intdiv($index, 26);
        }
        return $letter;
    }

    private static function createZip($sourceDir, $zipPath)
    {
        $files = new \RecursiveIteratorIterator(
            new \RecursiveDirectoryIterator($sourceDir),
            \RecursiveIteratorIterator::LEAVES_ONLY
        );

        $zip = new \ZipArchive();
        if ($zip->open($zipPath, \ZipArchive::CREATE) !== TRUE) {
            throw new \Exception("Cannot create ZIP file");
        }

        foreach ($files as $file) {
            if (!$file->isDir()) {
                $filePath = $file->getRealPath();
                $relativePath = substr($filePath, strlen($sourceDir) + 1);
                $zip->addFile($filePath, $relativePath);
            }
        }

        $zip->close();
    }

    private static function deleteDirectory($dir)
    {
        if (!is_dir($dir)) return;
        $files = scandir($dir);
        foreach ($files as $file) {
            if ($file != '.' && $file != '..') {
                $path = $dir . '/' . $file;
                if (is_dir($path)) {
                    self::deleteDirectory($path);
                } else {
                    @unlink($path);
                }
            }
        }
        @rmdir($dir);
    }
}
